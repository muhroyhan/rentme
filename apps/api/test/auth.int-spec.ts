import { PrismaClient } from '@prisma/client';
import { normalizePhoneNumber } from '../src/domain/auth/credential-policy';
import { newAccount, startTestApp, type TestAppContext } from './utils/test-app';

/**
 * S1 token & session gates against a real database and the real app:
 * TC-TOK-01 … 09, plus TC-SEC-09 (no account enumeration) and TC-SEC-11
 * (SQL injection is inert).
 *
 * Clock-dependent cases (day 6 vs. day 8, 2h vs. 2h01m) are exercised by
 * rewriting `expires_at` in the database rather than by faking a global clock:
 * the value the server actually reads is the row, so moving the row is what
 * proves the server honours it.
 */
describe('Auth (e2e, Testcontainers)', () => {
  let ctx: TestAppContext;
  let prisma: PrismaClient;

  beforeAll(async () => {
    ctx = await startTestApp('rentme_auth_test');
    prisma = new PrismaClient({ datasources: { db: { url: ctx.databaseUrl } } });
  }, 180_000);

  afterAll(async () => {
    await prisma?.$disconnect();
    await ctx?.stop();
  });

  const post = (path: string, body: unknown) =>
    ctx.request(ctx.app.getHttpServer()).post(`${ctx.baseUrl}${path}`).send(body);

  async function registerAccount(overrides: Partial<Record<string, string>> = {}) {
    const payload = newAccount(overrides);
    const res = await post('/auth/register', payload);
    expect(res.status).toBe(201);
    return { payload, body: res.body as { user_id: string; email_verification_token: string } };
  }

  // --- Registration --------------------------------------------------------

  describe('registration (REQ-AUTH-01, 07)', () => {
    it('creates an account and hands back a demo verification token', async () => {
      const { body } = await registerAccount();
      expect(body.user_id).toMatch(/^\d+$/);
      expect(typeof body.email_verification_token).toBe('string');
    });

    it('stores the password as Argon2id, never as plaintext', async () => {
      const { payload, body } = await registerAccount();
      const user = await prisma.user.findUniqueOrThrow({
        where: { id: BigInt(body.user_id) },
        select: { passwordHash: true },
      });
      expect(user.passwordHash).toMatch(/^\$argon2id\$/);
      expect(user.passwordHash).not.toContain(payload.password);
    });

    it('rejects a duplicate email with 409 (§2.4.12, KLR-M)', async () => {
      const { payload } = await registerAccount();
      const res = await post('/auth/register', { ...newAccount(), email: payload.email });
      expect(res.status).toBe(409);
      expect(res.body.error).toBe('EMAIL_ALREADY_REGISTERED');
    });

    it('treats differently-cased emails as the same account (CITEXT)', async () => {
      const { payload } = await registerAccount();
      const res = await post('/auth/register', {
        ...newAccount(),
        email: payload.email.toUpperCase(),
      });
      expect(res.status).toBe(409);
    });

    it('TC-TOK-09: rejects a duplicate phone number with 409', async () => {
      const { payload } = await registerAccount();
      const res = await post('/auth/register', {
        ...newAccount(),
        phone_number: payload.phone_number,
      });
      expect(res.status).toBe(409);
      expect(res.body.error).toBe('PHONE_ALREADY_REGISTERED');
    });

    it('treats +62 and 0-prefixed spellings of one number as duplicates', async () => {
      const account = newAccount({ phone_number: '081999000111' });
      expect((await post('/auth/register', account)).status).toBe(201);
      const res = await post('/auth/register', {
        ...newAccount(),
        phone_number: '+62 819-9900-0111',
      });
      expect(res.status).toBe(409);
      expect(res.body.error).toBe('PHONE_ALREADY_REGISTERED');
    });

    it('rejects a password shorter than 8 characters', async () => {
      const res = await post('/auth/register', { ...newAccount(), password: '1234567' });
      expect(res.status).toBe(400);
    });
  });

  // --- Login ---------------------------------------------------------------

  describe('login (REQ-AUTH-06, TC-SEC-09)', () => {
    it('issues an access + refresh token pair', async () => {
      const { payload } = await registerAccount();
      const res = await post('/auth/login', {
        email: payload.email,
        password: payload.password,
      });
      expect(res.status).toBe(200);
      expect(typeof res.body.access_token).toBe('string');
      expect(typeof res.body.refresh_token).toBe('string');
      expect(res.body.expires_in).toBe(900);
    });

    it('TC-SEC-09: unknown email and wrong password return byte-identical responses', async () => {
      const { payload } = await registerAccount();

      const unknownEmail = await post('/auth/login', {
        email: `nobody${Date.now()}@rentme.test`,
        password: payload.password,
      });
      const wrongPassword = await post('/auth/login', {
        email: payload.email,
        password: 'wrong-password-entirely',
      });

      expect(unknownEmail.status).toBe(401);
      expect(wrongPassword.status).toBe(401);
      // toEqual on the whole envelope, not just the message: any field that
      // differed would be an enumeration oracle.
      expect(unknownEmail.body).toEqual(wrongPassword.body);
    });

    it('TC-SEC-09: forgot-password always answers 202, account or not', async () => {
      const { payload } = await registerAccount();
      const known = await post('/auth/password/forgot', { email: payload.email });
      const unknown = await post('/auth/password/forgot', {
        email: `nobody${Date.now()}@rentme.test`,
      });
      expect(known.status).toBe(202);
      expect(unknown.status).toBe(202);
    });

    it('TC-SEC-11: an SQL injection payload is inert, not an error and not a bypass', async () => {
      const res = await post('/auth/login', {
        email: "admin@rentme.test' OR '1'='1",
        password: "' OR 1=1 --",
      });
      // 400 (fails email validation) or 401 (no such account) — never 200, and
      // never a 500 from a broken query.
      expect([400, 401]).toContain(res.status);

      const stillThere = await prisma.user.count();
      expect(stillThere).toBeGreaterThan(0);
    });

    it('TC-SEC-11: an injection payload in a path parameter cannot reach a query', async () => {
      const { token } = await loginFresh();
      const res = await ctx
        .request(ctx.app.getHttpServer())
        .get(`${ctx.baseUrl}/me/addresses/1 OR 1=1`)
        .set('Authorization', `Bearer ${token}`);
      expect([400, 404]).toContain(res.status);
    });
  });

  // --- Refresh rotation ----------------------------------------------------

  describe('refresh rotation (TC-TOK-06, TC-TOK-07)', () => {
    it('rotates: the new token works, and returns a different token each time', async () => {
      const { refreshToken } = await loginFresh();
      const first = await post('/auth/refresh', { refresh_token: refreshToken });
      expect(first.status).toBe(200);
      expect(first.body.refresh_token).not.toBe(refreshToken);

      const second = await post('/auth/refresh', {
        refresh_token: first.body.refresh_token,
      });
      expect(second.status).toBe(200);
    });

    it('TC-TOK-06: replaying a rotated token is 401 and revokes the whole family', async () => {
      const { refreshToken } = await loginFresh();
      const rotated = await post('/auth/refresh', { refresh_token: refreshToken });
      const liveToken = rotated.body.refresh_token as string;

      // Replay the original, already-rotated token.
      const replay = await post('/auth/refresh', { refresh_token: refreshToken });
      expect(replay.status).toBe(401);

      // The legitimately-rotated descendant must now be dead too — otherwise
      // an attacker who triggered the replay keeps a working session.
      const afterRevocation = await post('/auth/refresh', { refresh_token: liveToken });
      expect(afterRevocation.status).toBe(401);
    });

    it('TC-TOK-07: refresh tokens are stored hashed, never in the clear', async () => {
      const { refreshToken } = await loginFresh();
      const rows = await prisma.refreshToken.findMany({ select: { tokenHash: true } });

      expect(rows.length).toBeGreaterThan(0);
      for (const row of rows) {
        expect(row.tokenHash).toMatch(/^[0-9a-f]{64}$/);
        expect(row.tokenHash).not.toBe(refreshToken);
      }
      // Dump the whole table as text and confirm the live token is absent.
      expect(JSON.stringify(rows)).not.toContain(refreshToken);
    });

    it('rejects an expired refresh token', async () => {
      const { refreshToken } = await loginFresh();
      await prisma.refreshToken.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
      const res = await post('/auth/refresh', { refresh_token: refreshToken });
      expect(res.status).toBe(401);
      await prisma.refreshToken.updateMany({
        data: { expiresAt: new Date(Date.now() + 86_400_000) },
      });
    });

    it('logout revokes the family, so the refresh token stops working', async () => {
      const { refreshToken } = await loginFresh();
      const out = await post('/auth/logout', { refresh_token: refreshToken });
      expect(out.status).toBe(204);
      const res = await post('/auth/refresh', { refresh_token: refreshToken });
      expect(res.status).toBe(401);
    });
  });

  // --- Email verification --------------------------------------------------

  describe('email verification (TC-TOK-01, 02, 03)', () => {
    it('TC-TOK-01: a token used on day 6 verifies the account', async () => {
      const { body } = await registerAccount();
      await setEmailTokenRemaining(dayOffset(1)); // day 6 of 7 — one day left

      const res = await post('/auth/email/verify', { token: body.email_verification_token });
      expect(res.status).toBe(200);

      const user = await prisma.user.findUniqueOrThrow({
        where: { id: BigInt(body.user_id) },
        select: { emailVerifiedAt: true },
      });
      expect(user.emailVerifiedAt).not.toBeNull();
    });

    it('TC-TOK-02: a token used on day 8 is 401 and leaves the account unverified', async () => {
      const { body } = await registerAccount();
      await setEmailTokenRemaining(-dayOffset(1)); // day 8 of 7 — lapsed a day ago

      const res = await post('/auth/email/verify', { token: body.email_verification_token });
      expect(res.status).toBe(401);

      const user = await prisma.user.findUniqueOrThrow({
        where: { id: BigInt(body.user_id) },
        select: { emailVerifiedAt: true },
      });
      expect(user.emailVerifiedAt).toBeNull();
    });

    it('TC-TOK-03: the second use of a valid token is rejected', async () => {
      const { body } = await registerAccount();
      expect(
        (await post('/auth/email/verify', { token: body.email_verification_token })).status,
      ).toBe(200);
      const second = await post('/auth/email/verify', {
        token: body.email_verification_token,
      });
      expect(second.status).toBe(401);
    });

    it('rejects a token that was never issued', async () => {
      const res = await post('/auth/email/verify', { token: 'not-a-real-token' });
      expect(res.status).toBe(401);
    });

    it('stores email verification tokens hashed', async () => {
      const { body } = await registerAccount();
      const rows = await prisma.emailVerificationToken.findMany({ select: { tokenHash: true } });
      expect(JSON.stringify(rows)).not.toContain(body.email_verification_token);
    });
  });

  // --- Password reset ------------------------------------------------------

  describe('password reset (TC-TOK-04, 05)', () => {
    async function requestReset(email: string): Promise<string> {
      const res = await post('/auth/password/forgot', { email });
      expect(res.status).toBe(202);
      return res.body.reset_token as string;
    }

    it('resets the password, and the new one actually works', async () => {
      const { payload } = await registerAccount();
      const token = await requestReset(payload.email);

      const res = await post('/auth/password/reset', {
        token,
        new_password: 'brand-new-pass',
      });
      expect(res.status).toBe(200);

      const withNew = await post('/auth/login', {
        email: payload.email,
        password: 'brand-new-pass',
      });
      expect(withNew.status).toBe(200);
    });

    it('TC-TOK-05: the old password stops working after a reset', async () => {
      const { payload } = await registerAccount();
      const token = await requestReset(payload.email);
      await post('/auth/password/reset', { token, new_password: 'another-new-pass' });

      const withOld = await post('/auth/login', {
        email: payload.email,
        password: payload.password,
      });
      expect(withOld.status).toBe(401);
    });

    it('TC-TOK-05: a reset token cannot be used twice', async () => {
      const { payload } = await registerAccount();
      const token = await requestReset(payload.email);
      expect((await post('/auth/password/reset', { token, new_password: 'first-pass' })).status).toBe(
        200,
      );
      const second = await post('/auth/password/reset', { token, new_password: 'second-pass' });
      expect(second.status).toBe(401);
    });

    it('TC-TOK-04: a token used 2h01m after issue is 401', async () => {
      const { payload } = await registerAccount();
      const token = await requestReset(payload.email);
      await prisma.passwordResetToken.updateMany({
        where: { usedAt: null },
        data: { expiresAt: new Date(Date.now() - 60_000) },
      });

      const res = await post('/auth/password/reset', { token, new_password: 'too-late-pass' });
      expect(res.status).toBe(401);
    });

    it('a successful reset revokes every existing refresh token', async () => {
      const { payload } = await registerAccount();
      const login = await post('/auth/login', {
        email: payload.email,
        password: payload.password,
      });
      const refreshToken = login.body.refresh_token as string;

      const token = await requestReset(payload.email);
      await post('/auth/password/reset', { token, new_password: 'rotated-away-pass' });

      const res = await post('/auth/refresh', { refresh_token: refreshToken });
      expect(res.status).toBe(401);
    });
  });

  // --- Phone OTP -----------------------------------------------------------

  describe('phone OTP (TC-TOK-08)', () => {
    it('TC-TOK-08: wrong code rejected, then the correct code verifies the phone', async () => {
      const { payload, body } = await registerAccount();

      const request = await post('/auth/otp/request', { phone_number: payload.phone_number });
      expect(request.status).toBe(200);
      const demoCode = request.body.demo_code as string;
      expect(demoCode).toMatch(/^\d{6}$/);

      const wrong = await post('/auth/otp/verify', {
        phone_number: payload.phone_number,
        otp_code: demoCode === '000000' ? '111111' : '000000',
      });
      expect(wrong.status).toBe(401);

      const right = await post('/auth/otp/verify', {
        phone_number: payload.phone_number,
        otp_code: demoCode,
      });
      expect(right.status).toBe(200);

      const user = await prisma.user.findUniqueOrThrow({
        where: { id: BigInt(body.user_id) },
        select: { phoneVerifiedAt: true },
      });
      expect(user.phoneVerifiedAt).not.toBeNull();
    });

    it('TC-TOK-08: an expired code is rejected even when the digits are right', async () => {
      const { payload } = await registerAccount();
      const request = await post('/auth/otp/request', { phone_number: payload.phone_number });
      const demoCode = request.body.demo_code as string;

      // Normalized: the server stores `+62…`, so querying the raw `08…` form
      // the request was sent with would match no rows and silently expire
      // nothing.
      await prisma.phoneOtpCode.updateMany({
        where: { phoneNumber: normalizePhoneNumber(payload.phone_number), consumedAt: null },
        data: { expiresAt: new Date(Date.now() - 1000) },
      });

      const res = await post('/auth/otp/verify', {
        phone_number: payload.phone_number,
        otp_code: demoCode,
      });
      expect(res.status).toBe(401);
      expect(res.body.error).toBe('OTP_EXPIRED');
    });

    it('stores OTP codes hashed, so a database dump does not reveal them', async () => {
      const { payload } = await registerAccount();
      const request = await post('/auth/otp/request', { phone_number: payload.phone_number });
      const demoCode = request.body.demo_code as string;

      const rows = await prisma.phoneOtpCode.findMany({ select: { codeHash: true } });
      expect(JSON.stringify(rows)).not.toContain(demoCode);
    });

    it('enforces the 60s resend cooldown', async () => {
      const { payload } = await registerAccount();
      expect((await post('/auth/otp/request', { phone_number: payload.phone_number })).status).toBe(
        200,
      );
      const tooSoon = await post('/auth/otp/request', { phone_number: payload.phone_number });
      expect(tooSoon.status).toBe(429);
      expect(tooSoon.body.error).toBe('OTP_RESEND_COOLDOWN');
    });

    it('burns the code after 5 failed attempts', async () => {
      const { payload } = await registerAccount();
      const request = await post('/auth/otp/request', { phone_number: payload.phone_number });
      const demoCode = request.body.demo_code as string;
      const wrong = demoCode === '000000' ? '111111' : '000000';

      for (let i = 0; i < 5; i += 1) {
        const res = await post('/auth/otp/verify', {
          phone_number: payload.phone_number,
          otp_code: wrong,
        });
        expect(res.status).toBe(401);
      }

      // Even the correct code is dead now — the ceiling is what makes a
      // 6-digit secret safe.
      const withCorrect = await post('/auth/otp/verify', {
        phone_number: payload.phone_number,
        otp_code: demoCode,
      });
      expect(withCorrect.status).toBe(401);
    });
  });

  // --- helpers -------------------------------------------------------------

  const dayOffset = (days: number) => days * 24 * 60 * 60 * 1000;

  /**
   * Rewrites the newest email token's expiry to `now + remainingMs`.
   *
   * "Used on day 6" of a 7-day token means one day of life left, so the test
   * passes +1 day; "day 8" means it lapsed a day ago, so -1 day. Moving the
   * row is what proves the server reads it, which faking a clock would not.
   */
  async function setEmailTokenRemaining(remainingMs: number): Promise<void> {
    const row = await prisma.emailVerificationToken.findFirstOrThrow({
      where: { usedAt: null },
      orderBy: { id: 'desc' },
    });
    await prisma.emailVerificationToken.update({
      where: { id: row.id },
      data: { expiresAt: new Date(Date.now() + remainingMs) },
    });
  }

  async function loginFresh(): Promise<{ token: string; refreshToken: string; email: string }> {
    const { payload } = await registerAccount();
    const res = await post('/auth/login', {
      email: payload.email,
      password: payload.password,
    });
    expect(res.status).toBe(200);
    return {
      token: res.body.access_token as string,
      refreshToken: res.body.refresh_token as string,
      email: payload.email,
    };
  }
});
