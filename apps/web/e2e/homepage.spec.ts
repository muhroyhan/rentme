import { test, expect } from '@playwright/test';

test.describe('homepage skeleton (S0)', () => {
  test('renders header, footer, hero', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.site-header .brand')).toContainText('rentme');
    await expect(page.locator('h1')).toContainText('Sewa apa pun, dari orang di sekitarmu');
    await expect(page.locator('.site-footer')).toBeVisible();
  });

  test('SearchOverlay opens from slim header, traps focus, Esc closes and returns focus', async ({ page }) => {
    await page.goto('/faq');

    const trigger = page.getByRole('button', { name: 'Cari item' });
    await trigger.focus();
    await trigger.click();

    const dialog = page.getByRole('dialog', { name: 'Cari item' });
    await expect(dialog).toBeVisible();

    // Focus should have moved into the dialog (first focusable element in DOM order).
    await expect(page.getByRole('button', { name: 'Tutup pencarian' })).toBeFocused();

    // Tab through every focusable element; focus must stay inside the dialog.
    const focusableCount = await dialog.locator('a[href], button, input, select, textarea, [tabindex]').count();
    for (let i = 0; i < focusableCount + 2; i++) {
      await page.keyboard.press('Tab');
      const activeInDialog = await page.evaluate(() => {
        const dlg = document.querySelector('[role="dialog"]');
        return dlg ? dlg.contains(document.activeElement) : false;
      });
      expect(activeInDialog).toBe(true);
    }

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('mobile drawer toggles open and closed via real state', async ({ page }) => {
    await page.setViewportSize({ width: 480, height: 900 });

    // Since S1 every `(app)` route is behind a session, so the shell can only
    // be reached by logging in. The seeded demo renter (C9) is a real account
    // with a real password — no test-only bypass exists, deliberately.
    await page.goto('/masuk');
    await page.getByLabel('Email').fill('renter@rentme.demo');
    await page.getByLabel('Kata sandi').fill('demo1234');
    await page.getByRole('button', { name: 'Masuk', exact: true }).click();
    await expect(page).toHaveURL(/\/akun\/profil$/);

    await page.goto('/pesanan');

    const sidebar = page.locator('#sidebar');
    const toggle = page.getByRole('button', { name: 'Buka menu navigasi' });

    // Drawer starts closed (off-canvas, translated out of view).
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(sidebar).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });
});
