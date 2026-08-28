import { Algorithm, hash, verify } from '@node-rs/argon2';
import { newAccount, startTestApp, type TestAppContext } from './utils/test-app';

/**
 * ⚡ §9.5 S1 performance gate: p95 login < 300 ms, **measured**, with the
 * hashing budget separated out and reported on its own.
 *
 * The separation is the useful part. Login latency is dominated by Argon2id by
 * design, so a single total would leave it unclear whether a regression came
 * from the hash parameters (intended cost) or from the code around them
 * (unintended cost). Measuring both means a future change to either is legible.
 */
describe('Login performance (§9.5 S1 ⚡)', () => {
  let ctx: TestAppContext;
  const SAMPLES = 40;
  const P95_BUDGET_MS = 300;

  beforeAll(async () => {
    ctx = await startTestApp('rentme_perf_test');
  }, 180_000);

  afterAll(async () => {
    await ctx?.stop();
  });

  function percentile(values: number[], p: number): number {
    const sorted = [...values].sort((a, b) => a - b);
    const index = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
    return sorted[index] ?? 0;
  }

  it(`keeps p95 login under ${P95_BUDGET_MS} ms and reports the hashing share`, async () => {
    const payload = newAccount();
    const registered = await ctx
      .request(ctx.app.getHttpServer())
      .post(`${ctx.baseUrl}/auth/register`)
      .send(payload);
    expect(registered.status).toBe(201);

    // Warm-up: the first call pays for JIT and connection setup, which is not
    // what this gate is about.
    for (let i = 0; i < 3; i += 1) {
      await ctx
        .request(ctx.app.getHttpServer())
        .post(`${ctx.baseUrl}/auth/login`)
        .send({ email: payload.email, password: payload.password });
    }

    const durations: number[] = [];
    for (let i = 0; i < SAMPLES; i += 1) {
      const start = process.hrtime.bigint();
      const res = await ctx
        .request(ctx.app.getHttpServer())
        .post(`${ctx.baseUrl}/auth/login`)
        .send({ email: payload.email, password: payload.password });
      const elapsedMs = Number(process.hrtime.bigint() - start) / 1_000_000;
      expect(res.status).toBe(200);
      durations.push(elapsedMs);
    }

    // Same Argon2id profile as PasswordHasherService.
    const options = {
      algorithm: Algorithm.Argon2id,
      memoryCost: 19_456,
      timeCost: 2,
      parallelism: 1,
    };
    const storedHash = await hash(payload.password, options);
    const hashDurations: number[] = [];
    for (let i = 0; i < SAMPLES; i += 1) {
      const start = process.hrtime.bigint();
      await verify(storedHash, payload.password, options);
      hashDurations.push(Number(process.hrtime.bigint() - start) / 1_000_000);
    }

    const loginP95 = percentile(durations, 95);
    const hashP95 = percentile(hashDurations, 95);

    // Printed, not just asserted: the numbers are the sprint's evidence.
    console.log(
      `[perf] login p50=${percentile(durations, 50).toFixed(1)}ms ` +
        `p95=${loginP95.toFixed(1)}ms (budget ${P95_BUDGET_MS}ms, n=${SAMPLES}) | ` +
        `Argon2id verify p95=${hashP95.toFixed(1)}ms — ` +
        `${((hashP95 / loginP95) * 100).toFixed(0)}% of the login budget`,
    );

    expect(loginP95).toBeLessThan(P95_BUDGET_MS);
  }, 180_000);
});
