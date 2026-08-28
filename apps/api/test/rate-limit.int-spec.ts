import { newAccount, startTestApp, type TestAppContext } from './utils/test-app';

/**
 * TC-SEC-10 — rate limiting is on for login, OTP, and password reset.
 *
 * Its own suite because it is the one place the throttler must be *enabled*:
 * the rest of the integration tests would otherwise exhaust their own quota
 * registering accounts. `THROTTLE_IN_TEST=true` flips the skipIf in
 * AppModule — the bypass is gated on NODE_ENV=test precisely so it cannot be
 * switched on anywhere real.
 */
describe('Rate limiting (TC-SEC-10)', () => {
  let ctx: TestAppContext;

  beforeAll(async () => {
    process.env.THROTTLE_IN_TEST = 'true';
    ctx = await startTestApp('rentme_ratelimit_test');
  }, 180_000);

  afterAll(async () => {
    await ctx?.stop();
    delete process.env.THROTTLE_IN_TEST;
  });

  const post = (path: string, body: unknown) =>
    ctx.request(ctx.app.getHttpServer()).post(`${ctx.baseUrl}${path}`).send(body);

  it('TC-SEC-10: 20 consecutive failed logins do not all reach the password check', async () => {
    const email = `bruteforce${Date.now()}@rentme.test`;
    const statuses: number[] = [];

    for (let attempt = 0; attempt < 20; attempt += 1) {
      const res = await post('/auth/login', { email, password: `guess-${attempt}` });
      statuses.push(res.status);
    }

    const reachedPasswordCheck = statuses.filter((status) => status === 401).length;
    const throttled = statuses.filter((status) => status === 429).length;

    // The limit is 10/minute: at most 10 of the 20 may be answered on the
    // merits, and the rest must be refused outright.
    expect(reachedPasswordCheck).toBeLessThanOrEqual(10);
    expect(throttled).toBeGreaterThan(0);
    expect(reachedPasswordCheck + throttled).toBe(20);
  }, 60_000);

  it('rate-limits OTP requests, so the SMS path cannot be used as a pump', async () => {
    const phone = '081555000111';
    const statuses: number[] = [];
    for (let attempt = 0; attempt < 12; attempt += 1) {
      const res = await post('/auth/otp/request', { phone_number: phone });
      statuses.push(res.status);
    }
    expect(statuses.filter((status) => status === 429).length).toBeGreaterThan(0);
  }, 60_000);

  it('rate-limits password reset requests', async () => {
    const statuses: number[] = [];
    for (let attempt = 0; attempt < 12; attempt += 1) {
      const res = await post('/auth/password/forgot', { email: `probe${attempt}@rentme.test` });
      statuses.push(res.status);
    }
    expect(statuses.filter((status) => status === 429).length).toBeGreaterThan(0);
  }, 60_000);

  it('rate-limits registration — the 409 must not become an email-checking oracle', async () => {
    const statuses: number[] = [];
    for (let attempt = 0; attempt < 12; attempt += 1) {
      const res = await post('/auth/register', newAccount());
      statuses.push(res.status);
    }
    expect(statuses.filter((status) => status === 429).length).toBeGreaterThan(0);
  }, 60_000);
});
