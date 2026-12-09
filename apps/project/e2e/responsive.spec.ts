import { expect, test } from '@playwright/test';

const ROUTES = ['/users', '/billing', '/settings', '/demo'] as const;

test.describe('Responsive layout & runtime health', () => {
  for (const route of ROUTES) {
    test(`${route} renders without console/page errors or horizontal overflow`, async ({
      page,
    }) => {
      const pageErrors: string[] = [];
      const consoleErrors: string[] = [];

      page.on('pageerror', (err) => pageErrors.push(err.message));
      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text());
        }
      });

      await page.goto(route);
      await expect(page.locator('main')).toBeVisible();

      // Wait for client hydration & async data tables to settle before measuring overflow.
      await page.waitForLoadState('networkidle');

      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));

      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);
      expect(pageErrors).toEqual([]);
      expect(consoleErrors).toEqual([]);
    });
  }
});
