import { test, expect, type Page } from '@playwright/test';

/**
 * E2E-01, first half (§9.5 S1 point 5): registrasi → OTP → verifikasi email →
 * login, driven through the real UI against the real API.
 *
 * The API must be reachable. In CI the workflow starts Postgres, runs the
 * migrations and the seeder, and boots apps/api before Playwright — so an
 * unreachable API there is a failure, not a reason to skip. Locally, where
 * Docker may simply not be running, the suite skips with a message that says
 * exactly what to start.
 */
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1';

let apiUp = false;

test.beforeAll(async ({ request }) => {
  try {
    const res = await request.get(`${API_BASE_URL}/health`, { timeout: 5_000 });
    apiUp = res.ok();
  } catch {
    apiUp = false;
  }
  if (!apiUp && process.env.CI) {
    throw new Error(`API tidak dapat dihubungi di ${API_BASE_URL} — E2E-01 tidak boleh dilewati di CI.`);
  }
});

test.beforeEach(() => {
  test.skip(
    !apiUp,
    `API tidak berjalan di ${API_BASE_URL}. Jalankan: npm run dev:infra && npm run start:dev -w apps/api`,
  );
});

/** Unique per run so the 409 path (REQ-AUTH-07) never fires by accident. */
function uniqueIdentity() {
  const stamp = Date.now().toString().slice(-9);
  return {
    email: `e2e.${stamp}@rentme.demo`,
    localPhone: `8${stamp}`,
    password: 'demo1234',
    fullName: 'Budi E2E',
  };
}

async function register(page: Page, identity: ReturnType<typeof uniqueIdentity>) {
  await page.goto('/daftar');
  await page.getByLabel('Nama lengkap').fill(identity.fullName);
  await page.getByLabel('Email').fill(identity.email);
  await page.getByLabel('Nomor telepon').fill(identity.localPhone);
  await page.getByLabel('Kata sandi').fill(identity.password);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Lanjutkan ke verifikasi telepon' }).click();
  // Wait for the redirect before doing anything else: navigating away sooner
  // aborts the in-flight POST /auth/register and the account is never created.
  await expect(page).toHaveURL(/\/verifikasi-telepon$/);
}

test.describe('E2E-01 (paruh pertama) — registrasi → OTP → verifikasi email → login', () => {
  test('a new account can be created, verified, and logged into', async ({ page }) => {
    const identity = uniqueIdentity();

    await register(page, identity);

    // --- OTP ---------------------------------------------------------------
    await expect(page).toHaveURL(/\/verifikasi-telepon$/);
    const demoCode = page.locator('.alert-info .mono');
    await expect(demoCode).toBeVisible();
    const code = ((await demoCode.textContent()) ?? '').trim();
    expect(code).toMatch(/^\d{6}$/);

    for (let i = 0; i < 6; i++) {
      await page.getByLabel(`Digit ${i + 1} dari 6`).fill(code[i]!);
    }
    await page.getByRole('button', { name: 'Verifikasi', exact: true }).click();

    // --- Verifikasi email --------------------------------------------------
    await expect(page).toHaveURL(/\/verifikasi-email$/);
    await expect(page.getByText('Email kamu terverifikasi.')).toBeVisible();

    // --- Login -------------------------------------------------------------
    await page.getByRole('link', { name: 'Masuk ke akunmu' }).click();
    await expect(page).toHaveURL(/\/masuk$/);
    await page.getByLabel('Email').fill(identity.email);
    await page.getByLabel('Kata sandi').fill(identity.password);
    await page.getByRole('button', { name: 'Masuk', exact: true }).click();

    await expect(page).toHaveURL(/\/akun\/profil$/);
    await expect(page.getByRole('heading', { name: identity.fullName })).toBeVisible();
    // GET /me feeds the topbar: identity status comes from the Kamus Status,
    // and a freshly registered account has not started KYC.
    await expect(page.locator('.app-topbar .badge-attr')).toHaveText('Belum Diverifikasi');
  });

  test('wrong credentials are rejected with one message that reveals nothing', async ({ page }) => {
    await page.goto('/masuk');
    await page.getByLabel('Email').fill('tidak.ada.sama.sekali@rentme.demo');
    await page.getByLabel('Kata sandi').fill('salahsekali');
    await page.getByRole('button', { name: 'Masuk', exact: true }).click();

    // Same copy the server returns for a wrong password on a real account
    // (TC-SEC-09) — the UI must not soften one case or the other.
    await expect(page.locator('.error-text')).toHaveText('Email atau kata sandi salah.');
    await expect(page).toHaveURL(/\/masuk$/);
  });
});
