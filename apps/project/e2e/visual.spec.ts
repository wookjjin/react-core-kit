import { expect, test } from '@playwright/test';

test.describe('Pixel Visual Regression (Chromium)', () => {
  test('matches /users light, dark, and cobalt preset screenshots', async ({ page }) => {
    await page.goto('/users');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page).toHaveScreenshot('users-light.png', { fullPage: false });

    await page.getByRole('button', { name: '테마 설정' }).click();
    await page.getByRole('radio', { name: '다크 모드' }).click();
    await page.getByRole('button', { name: 'Default' }).click();
    await page.getByRole('button', { name: 'Cobalt' }).click();
    await page.keyboard.press('Escape');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('html')).toHaveAttribute('data-primary', 'indigo');
    await expect(page).toHaveScreenshot('users-dark-cobalt.png', { fullPage: false });

    await page.getByRole('button', { name: '테마 설정' }).click();
    await page.getByRole('button', { name: '초기화' }).click();
    await page.keyboard.press('Escape');
  });

  test('matches /billing, /settings, and /demo screenshots', async ({ page }) => {
    for (const route of ['/billing', '/settings', '/demo'] as const) {
      await page.goto(route);
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
      const name = `${route.slice(1)}-light.png`;
      await expect(page).toHaveScreenshot(name, { fullPage: false });
    }
  });
});
