import {
  PASSWORD_MIN_LENGTH,
  checkLoginPreconditions,
  isPasswordAcceptable,
  normalizeEmail,
  normalizePhoneNumber,
} from './credential-policy';

describe('password rules', () => {
  it('matches the "Minimal 8 karakter" hint on register.html', () => {
    expect(PASSWORD_MIN_LENGTH).toBe(8);
    expect(isPasswordAcceptable('1234567')).toBe(false);
    expect(isPasswordAcceptable('12345678')).toBe(true);
  });
});

describe('normalizeEmail', () => {
  it('lowercases and trims so one address cannot occupy two rows (REQ-AUTH-07)', () => {
    expect(normalizeEmail('  Budi.Santoso88@GMail.com ')).toBe('budi.santoso88@gmail.com');
  });
});

describe('normalizePhoneNumber (REQ-AUTH-07)', () => {
  it.each([
    ['081234567890', '+6281234567890'],
    ['6281234567890', '+6281234567890'],
    ['+6281234567890', '+6281234567890'],
    ['81234567890', '+6281234567890'],
    ['+62 812-3456-7890', '+6281234567890'],
    ['0812 3456 7890', '+6281234567890'],
  ])('collapses %s to %s', (input, expected) => {
    expect(normalizePhoneNumber(input)).toBe(expected);
  });

  it('maps every spelling of one number onto a single value', () => {
    const forms = ['081234567890', '+62 812-3456-7890', '6281234567890', '81234567890'];
    expect(new Set(forms.map(normalizePhoneNumber)).size).toBe(1);
  });
});

describe('checkLoginPreconditions (TC-SEC-09, REQ-AUTH-09)', () => {
  it('returns the same verdict for a missing account and a password-less account', () => {
    expect(checkLoginPreconditions(null)).toBe('invalidCredentials');
    expect(checkLoginPreconditions({ passwordHash: null, isBanned: false })).toBe(
      'invalidCredentials',
    );
  });

  it('asks the caller to check the password for a normal account', () => {
    expect(checkLoginPreconditions({ passwordHash: '$argon2id$...', isBanned: false })).toBe(
      'passwordCheckRequired',
    );
  });

  it('reports a banned account distinctly (REQ-AUTH-09)', () => {
    expect(checkLoginPreconditions({ passwordHash: '$argon2id$...', isBanned: true })).toBe(
      'banned',
    );
  });

  it('does not leak account existence through a ban check on a social-only account', () => {
    // No password to verify, so there is nothing to distinguish from "no such
    // account" — the ban state must not become the tell.
    expect(checkLoginPreconditions({ passwordHash: null, isBanned: true })).toBe(
      'invalidCredentials',
    );
  });
});
