import { PrismaClient } from '@prisma/client';
import { newAccount, startTestApp, type TestAppContext } from './utils/test-app';

/**
 * Account surface: `GET/PATCH /me`, addresses, bank infos, regions.
 *
 * The authorization cases here (TC-AUT-08) are the point of the suite: they use
 * a **real token belonging to a different user** against a **real row id**, and
 * then assert the victim row is untouched. Asserting only the status code would
 * pass even if the write had gone through and the response merely lied.
 */
describe('Account (e2e, Testcontainers)', () => {
  let ctx: TestAppContext;
  let prisma: PrismaClient;
  let districtId: string;
  let otherCityDistrictId: string;

  beforeAll(async () => {
    ctx = await startTestApp('rentme_account_test');
    prisma = new PrismaClient({ datasources: { db: { url: ctx.databaseUrl } } });

    // Regions are reference data; the address form cannot work without them.
    const jakarta = await prisma.city.create({
      data: { name: 'Jakarta Selatan', provinceName: 'DKI Jakarta' },
    });
    const bandung = await prisma.city.create({
      data: { name: 'Bandung', provinceName: 'Jawa Barat' },
    });
    const mampang = await prisma.district.create({
      data: { cityId: jakarta.id, name: 'Mampang Prapatan', latitude: -6.2497, longitude: 106.8228 },
    });
    const coblong = await prisma.district.create({
      data: { cityId: bandung.id, name: 'Coblong', latitude: -6.8898, longitude: 107.6142 },
    });
    districtId = String(mampang.id);
    otherCityDistrictId = String(coblong.id);
  }, 180_000);

  afterAll(async () => {
    await prisma?.$disconnect();
    await ctx?.stop();
  });

  const server = () => ctx.app.getHttpServer();
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  async function createUser(): Promise<{ token: string; userId: string; email: string }> {
    const payload = newAccount();
    const registered = await ctx.request(server()).post(`${ctx.baseUrl}/auth/register`).send(payload);
    expect(registered.status).toBe(201);
    const login = await ctx
      .request(server())
      .post(`${ctx.baseUrl}/auth/login`)
      .send({ email: payload.email, password: payload.password });
    expect(login.status).toBe(200);
    return {
      token: login.body.access_token as string,
      userId: registered.body.user_id as string,
      email: payload.email,
    };
  }

  const addressPayload = (overrides: Record<string, unknown> = {}) => ({
    label: 'Rumah',
    recipient_name: 'Budi Santoso',
    recipient_phone: '081234567890',
    address_line: 'Jl. Kemang Raya No. 45',
    district_id: Number(districtId),
    postal_code: '12730',
    ...overrides,
  });

  // --- Authentication is the default ---------------------------------------

  describe('unauthenticated access (REQ-AUTH-08)', () => {
    it.each(['/me', '/me/addresses', '/me/bank-infos'])(
      'GET %s without a token is 401',
      async (path) => {
        const res = await ctx.request(server()).get(`${ctx.baseUrl}${path}`);
        expect(res.status).toBe(401);
      },
    );

    it('POST /me/addresses without a token is 401', async () => {
      const res = await ctx.request(server()).post(`${ctx.baseUrl}/me/addresses`).send({});
      expect(res.status).toBe(401);
    });

    it('rejects a token signed with the wrong secret', async () => {
      const forged =
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxIiwiZW1haWwiOiJhQGIuY29tIn0.' +
        'not-a-valid-signature';
      const res = await ctx.request(server()).get(`${ctx.baseUrl}/me`).set(auth(forged));
      expect(res.status).toBe(401);
    });
  });

  // --- Profile -------------------------------------------------------------

  describe('GET/PATCH /me (§2.4.1)', () => {
    it('returns the profile with identity_status and balance_cents', async () => {
      const { token, userId, email } = await createUser();
      const res = await ctx.request(server()).get(`${ctx.baseUrl}/me`).set(auth(token));

      expect(res.status).toBe(200);
      expect(res.body.id).toBe(userId);
      expect(res.body.email).toBe(email);
      expect(res.body.identity_status).toBe('unverified');
      // Money crosses the wire as a string so BIGINT never becomes a float.
      expect(res.body.balance_cents).toBe('0');
      expect(res.body.email_verified).toBe(false);
    });

    it('never returns the password hash', async () => {
      const { token } = await createUser();
      const res = await ctx.request(server()).get(`${ctx.baseUrl}/me`).set(auth(token));
      expect(JSON.stringify(res.body)).not.toContain('argon2');
      expect(res.body.password_hash).toBeUndefined();
    });

    it('updates full_name', async () => {
      const { token } = await createUser();
      const res = await ctx
        .request(server())
        .patch(`${ctx.baseUrl}/me`)
        .set(auth(token))
        .send({ full_name: 'Budi Santoso Baru' });
      expect(res.status).toBe(200);
      expect(res.body.full_name).toBe('Budi Santoso Baru');
    });

    it('refuses to change email or phone here — each has its own verified flow', async () => {
      const { token, email } = await createUser();
      const res = await ctx
        .request(server())
        .patch(`${ctx.baseUrl}/me`)
        .set(auth(token))
        .send({ full_name: 'Nama Baru', email: 'hijack@rentme.test', phone_number: '080000000' });

      expect(res.status).toBe(200);
      // whitelist:true strips the unknown fields rather than honouring them.
      expect(res.body.email).toBe(email);
    });

    it('GET /me costs a constant number of queries (N+1 gate)', async () => {
      const { token } = await createUser();
      const res = await ctx.request(server()).get(`${ctx.baseUrl}/me`).set(auth(token));
      expect(Number(res.headers['x-query-count'])).toBeLessThanOrEqual(2);
    });
  });

  // --- Addresses -----------------------------------------------------------

  describe('addresses (REQ-ADDR-01, 02, 07)', () => {
    it('makes the first address primary even when the form did not ask', async () => {
      const { token } = await createUser();
      const res = await ctx
        .request(server())
        .post(`${ctx.baseUrl}/me/addresses`)
        .set(auth(token))
        .send(addressPayload({ is_primary: false }));

      expect(res.status).toBe(201);
      expect(res.body.is_primary).toBe(true);
      // GAP-05: coordinates come from the district centroid, and must be real.
      expect(Number(res.body.latitude)).toBeCloseTo(-6.2497, 3);
      expect(Number(res.body.longitude)).toBeCloseTo(106.8228, 3);
    });

    it('keeps exactly one primary when a second address is promoted', async () => {
      const { token, userId } = await createUser();
      const first = await ctx
        .request(server())
        .post(`${ctx.baseUrl}/me/addresses`)
        .set(auth(token))
        .send(addressPayload());
      const second = await ctx
        .request(server())
        .post(`${ctx.baseUrl}/me/addresses`)
        .set(auth(token))
        .send(addressPayload({ label: 'Kantor', is_primary: true }));

      expect(second.body.is_primary).toBe(true);

      const primaries = await prisma.userAddress.count({
        where: { userId: BigInt(userId), isPrimary: true },
      });
      expect(primaries).toBe(1);

      const reloaded = await prisma.userAddress.findUniqueOrThrow({
        where: { id: BigInt(first.body.id as string) },
        select: { isPrimary: true },
      });
      expect(reloaded.isPrimary).toBe(false);
    });

    it('promotes a successor when the primary is deleted — never zero primaries', async () => {
      const { token, userId } = await createUser();
      const first = await ctx
        .request(server())
        .post(`${ctx.baseUrl}/me/addresses`)
        .set(auth(token))
        .send(addressPayload());
      await ctx
        .request(server())
        .post(`${ctx.baseUrl}/me/addresses`)
        .set(auth(token))
        .send(addressPayload({ label: 'Kantor' }));

      const del = await ctx
        .request(server())
        .delete(`${ctx.baseUrl}/me/addresses/${first.body.id}`)
        .set(auth(token));
      expect(del.status).toBe(204);

      const remaining = await prisma.userAddress.findMany({
        where: { userId: BigInt(userId) },
        select: { isPrimary: true },
      });
      expect(remaining).toHaveLength(1);
      expect(remaining[0]?.isPrimary).toBe(true);
    });

    it('rejects an unknown district with 422 rather than writing a dangling FK', async () => {
      const { token } = await createUser();
      const res = await ctx
        .request(server())
        .post(`${ctx.baseUrl}/me/addresses`)
        .set(auth(token))
        .send(addressPayload({ district_id: 999_999 }));
      expect(res.status).toBe(422);
      expect(res.body.error).toBe('DISTRICT_NOT_FOUND');
    });

    it('lists 5 addresses in a constant number of queries (N+1 gate)', async () => {
      const { token } = await createUser();
      for (let i = 0; i < 5; i += 1) {
        await ctx
          .request(server())
          .post(`${ctx.baseUrl}/me/addresses`)
          .set(auth(token))
          .send(addressPayload({ label: `Alamat ${i}` }));
      }

      const res = await ctx.request(server()).get(`${ctx.baseUrl}/me/addresses`).set(auth(token));
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(5);
      // Joined, not fetched per row: 5 rows must not cost 5+ queries.
      expect(Number(res.headers['x-query-count'])).toBeLessThanOrEqual(3);
    });

    it('normalizes the recipient phone on write', async () => {
      const { token } = await createUser();
      const res = await ctx
        .request(server())
        .post(`${ctx.baseUrl}/me/addresses`)
        .set(auth(token))
        .send(addressPayload({ recipient_phone: '0812 3456 7890' }));
      expect(res.body.recipient_phone).toBe('+6281234567890');
    });
  });

  // --- TC-AUT-08 -----------------------------------------------------------

  describe('TC-AUT-08 — cross-user access is refused at the data boundary', () => {
    it("cannot read, update, or delete another user's address", async () => {
      const victim = await createUser();
      const attacker = await createUser();

      const created = await ctx
        .request(server())
        .post(`${ctx.baseUrl}/me/addresses`)
        .set(auth(victim.token))
        .send(addressPayload({ label: 'Rahasia' }));
      const victimAddressId = created.body.id as string;

      // The attacker's own list must not contain it.
      const list = await ctx
        .request(server())
        .get(`${ctx.baseUrl}/me/addresses`)
        .set(auth(attacker.token));
      expect(list.body).toHaveLength(0);

      const update = await ctx
        .request(server())
        .patch(`${ctx.baseUrl}/me/addresses/${victimAddressId}`)
        .set(auth(attacker.token))
        .send({ label: 'Dibajak' });
      expect(update.status).toBe(403);
      expect(update.body.error).toBe('NO_DATA_FOUND');

      const remove = await ctx
        .request(server())
        .delete(`${ctx.baseUrl}/me/addresses/${victimAddressId}`)
        .set(auth(attacker.token));
      expect(remove.status).toBe(403);

      // The row itself must be untouched — a 403 that still wrote would be worse
      // than no check at all.
      const row = await prisma.userAddress.findUniqueOrThrow({
        where: { id: BigInt(victimAddressId) },
        select: { label: true },
      });
      expect(row.label).toBe('Rahasia');
    });

    it('answers identically for a nonexistent id and someone else’s id', async () => {
      const victim = await createUser();
      const attacker = await createUser();
      const created = await ctx
        .request(server())
        .post(`${ctx.baseUrl}/me/addresses`)
        .set(auth(victim.token))
        .send(addressPayload());

      const foreign = await ctx
        .request(server())
        .delete(`${ctx.baseUrl}/me/addresses/${created.body.id}`)
        .set(auth(attacker.token));
      const nonexistent = await ctx
        .request(server())
        .delete(`${ctx.baseUrl}/me/addresses/99999999`)
        .set(auth(attacker.token));

      // Identical responses: telling them apart would enumerate which ids exist.
      expect(foreign.status).toBe(nonexistent.status);
      expect(foreign.body).toEqual(nonexistent.body);
    });

    it("cannot see another user's bank info", async () => {
      const victim = await createUser();
      const attacker = await createUser();
      await ctx
        .request(server())
        .post(`${ctx.baseUrl}/me/bank-infos`)
        .set(auth(victim.token))
        .send({ bank_name: 'BCA', account_number: '1234567890', account_holder_name: 'Victim' });

      const res = await ctx
        .request(server())
        .get(`${ctx.baseUrl}/me/bank-infos`)
        .set(auth(attacker.token));
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(0);
    });

    it('a token identifies its own user, not whoever the URL names', async () => {
      const victim = await createUser();
      const attacker = await createUser();
      const res = await ctx.request(server()).get(`${ctx.baseUrl}/me`).set(auth(attacker.token));
      expect(res.body.id).not.toBe(victim.userId);
    });
  });

  // --- Bank info -----------------------------------------------------------

  describe('bank infos (REQ-FIN-03, 09)', () => {
    it('creates a bank account and marks the first one primary', async () => {
      const { token } = await createUser();
      const res = await ctx
        .request(server())
        .post(`${ctx.baseUrl}/me/bank-infos`)
        .set(auth(token))
        .send({ bank_name: 'BCA', account_number: '1234567890', account_holder_name: 'Budi' });

      expect(res.status).toBe(201);
      expect(res.body.is_primary).toBe(true);
    });

    it('keeps exactly one primary bank account', async () => {
      const { token, userId } = await createUser();
      const payload = { bank_name: 'BCA', account_number: '111', account_holder_name: 'Budi' };
      await ctx.request(server()).post(`${ctx.baseUrl}/me/bank-infos`).set(auth(token)).send(payload);
      await ctx
        .request(server())
        .post(`${ctx.baseUrl}/me/bank-infos`)
        .set(auth(token))
        .send({ ...payload, account_number: '222', is_primary: true });

      const primaries = await prisma.userBankInfo.count({
        where: { userId: BigInt(userId), isPrimary: true },
      });
      expect(primaries).toBe(1);
    });

    it('rejects an incomplete bank account', async () => {
      const { token } = await createUser();
      const res = await ctx
        .request(server())
        .post(`${ctx.baseUrl}/me/bank-infos`)
        .set(auth(token))
        .send({ bank_name: 'BCA' });
      expect(res.status).toBe(400);
    });
  });

  // --- Regions -------------------------------------------------------------

  describe('regions (REQ-ADDR-07)', () => {
    it('lists cities without a token — a guest fills in an address too', async () => {
      const res = await ctx.request(server()).get(`${ctx.baseUrl}/regions/cities`);
      expect(res.status).toBe(200);
      expect(res.body.length).toBeGreaterThanOrEqual(2);
    });

    it('cascades: districts are scoped to the requested city', async () => {
      const cities = await ctx.request(server()).get(`${ctx.baseUrl}/regions/cities`);
      const jakarta = (cities.body as { id: string; name: string }[]).find(
        (c) => c.name === 'Jakarta Selatan',
      );
      const res = await ctx
        .request(server())
        .get(`${ctx.baseUrl}/regions/districts?cityId=${jakarta?.id}`);

      expect(res.status).toBe(200);
      const ids = (res.body as { id: string }[]).map((d) => d.id);
      expect(ids).toContain(districtId);
      expect(ids).not.toContain(otherCityDistrictId);
    });

    it('rejects a non-numeric cityId rather than passing it to a query', async () => {
      const res = await ctx.request(server()).get(`${ctx.baseUrl}/regions/districts?cityId=1;DROP`);
      expect(res.status).toBe(400);
    });
  });
});
