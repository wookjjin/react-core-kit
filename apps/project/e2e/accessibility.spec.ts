import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const ROUTES = ['/users', '/billing', '/settings', '/demo'] as const;
const THEMES = ['light', 'dark'] as const;

test.describe('WCAG 2.1 AA Accessibility Audit (axe-core)', () => {
  for (const theme of THEMES) {
    for (const route of ROUTES) {
      test(`${route} (${theme} theme) has zero WCAG 2.1 AA violations`, async ({ page }) => {
        if (theme === 'dark') {
          await page.context().addCookies([
            {
              name: 'core-console-theme',
              value: 'dark',
              domain: new URL(test.info().project.use.baseURL ?? 'http://127.0.0.1').hostname,
              path: '/',
            },
          ]);
        }

        await page.goto(route);
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expect(page.locator('main')).toBeVisible();
        await page.waitForLoadState('networkidle');

        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze();

        expect(results.violations).toEqual([]);
      });
    }
  }

  test('/users with ThemeCustomizer popover open has zero WCAG 2.1 AA violations', async ({
    page,
  }) => {
    await page.goto('/users');
    await page.getByRole('button', { name: '테마 설정' }).click();
    await page.getByRole('button', { name: /Primary/ }).click();

    await expect(page.getByRole('region', { name: 'Primary 강조색' })).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    expect(results.violations).toEqual([]);
  });

  test('/users with SessionSwitcher popover open has zero WCAG 2.1 AA violations', async ({
    page,
  }) => {
    await page.goto('/users');
    await page.getByRole('button', { name: '세션 역할 전환' }).click();
    await expect(page.getByRole('group', { name: '세션 역할 선택' })).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    expect(results.violations).toEqual([]);
  });
});
