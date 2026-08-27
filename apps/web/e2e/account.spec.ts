import { test, expect, type Page } from '@playwright/test';

/**
 * The account surface (§9.5 S1): the address list + modal, its city→district
 * cascade (REQ-ADDR-07), and the primary-address rule as the list shows it.
 *
 * Same API precondition as e2e/auth.spec.ts: required in CI, skipped with an
 * explanatory message when Docker simply is not running locally.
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

test.describe('alamat — kaskade kota→kecamatan dan perangkap fokus modal', () => {
  test('address modal cascades city→district, saves, and Esc returns focus', async ({ page }) => {
    const identity = uniqueIdentity();
    await register(page, identity);

    // Straight to login: phone/email verification is not a precondition for
    // managing addresses, only for renting (REQ-AUTH-03/04 vs REQ-ADDR-01).
    await page.goto('/masuk');
    await page.getByLabel('Email').fill(identity.email);
    await page.getByLabel('Kata sandi').fill(identity.password);
    await page.getByRole('button', { name: 'Masuk', exact: true }).click();
    await expect(page).toHaveURL(/\/akun\/profil$/);

    await page.goto('/akun/alamat');
    const trigger = page.getByRole('button', { name: '+ Tambah alamat' }).first();
    await trigger.focus();
    await trigger.click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    // Esc closes and hands focus back to whatever opened it (S0 utang
    // implementasi, reused here rather than reimplemented).
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();

    await trigger.click();
    await expect(page.getByRole('dialog')).toBeVisible();

    // REQ-ADDR-07: districts only appear once a city is chosen.
    const districtSelect = page.getByLabel('Kecamatan');
    await expect(districtSelect).toBeDisabled();

    const citySelect = page.getByLabel('Kota');
    const cityValue = await citySelect.locator('option').nth(1).getAttribute('value');
    await citySelect.selectOption(cityValue!);
    await expect(districtSelect).toBeEnabled();

    await page.getByLabel('Label alamat').fill('Rumah');
    await page.getByLabel('Nama penerima').fill(identity.fullName);
    await page.getByLabel('Telepon penerima').fill('081234567890');
    await page.getByLabel('Alamat lengkap').fill('Jl. Kemang Raya No. 45, RT 03/RW 05');
    await page.getByLabel('Kode pos').fill('12730');
    await page.getByRole('button', { name: 'Simpan alamat' }).click();

    // Toast title comes from the Peta Aksi → Toast, verbatim (rule P3).
    await expect(page.locator('.toast-title')).toHaveText('Alamat disimpan');
    // The first address is primary whatever the checkbox said — the rule lives
    // in the domain, and the list is what proves it ran.
    await expect(page.locator('.addr-card .badge-attr').first()).toHaveText('Utama');
  });
});
