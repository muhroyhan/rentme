import { Injectable } from '@nestjs/common';
import { Algorithm, hash, verify } from '@node-rs/argon2';

/**
 * Argon2id password hashing (§3.3 security gate).
 *
 * Argon2id specifically — not bcrypt, not PBKDF2 — because it is the only one
 * of the three that resists both GPU and side-channel attack, and the gate
 * names it explicitly.
 */
@Injectable()
export class PasswordHasherService {
  // OWASP's second recommended Argon2id profile (19 MiB, t=2, p=1). Picked so
  // the p95 login budget in §9.5 S1 (<300 ms) stays reachable while the cost
  // stays high enough to matter — the measured hashing share is reported
  // separately from total login latency for exactly this reason.
  private readonly options = {
    algorithm: Algorithm.Argon2id,
    memoryCost: 19_456,
    timeCost: 2,
    parallelism: 1,
  };

  /**
   * Pre-computed hash of a value nobody can log in with, used to spend the
   * same CPU on a login for an account that does not exist as on one that
   * does. Without it, "no such user" returns measurably faster than "wrong
   * password" and the timing itself enumerates accounts (TC-SEC-09).
   */
  private dummyHash: string | null = null;

  async hash(plain: string): Promise<string> {
    return hash(plain, this.options);
  }

  async verify(storedHash: string, plain: string): Promise<boolean> {
    try {
      return await verify(storedHash, plain, this.options);
    } catch {
      // A malformed/foreign hash is a failed verification, not a 500.
      return false;
    }
  }

  /**
   * Burns roughly one verification's worth of CPU. Call this on the
   * account-not-found branch of login so both branches cost the same.
   */
  async burnEquivalentWork(plain: string): Promise<void> {
    this.dummyHash ??= await this.hash('rentme-timing-equalizer');
    await this.verify(this.dummyHash, plain);
  }
}
