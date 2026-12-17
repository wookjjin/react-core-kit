import { expect, test } from '@playwright/test';

async function readThemeStyles(page: import('@playwright/test').Page) {
  return page.evaluate(() => {
    const html = document.documentElement;
    const bodyStyle = getComputedStyle(document.body);
    const rootStyle = getComputedStyle(html);
    const headerRect = document.querySelector('header')?.getBoundingClientRect();
    const mainRect = document.querySelector('main')?.getBoundingClientRect();

    return {
      theme: html.dataset.theme ?? '',
      primary: html.dataset.primary ?? '',
      backgroundColor: bodyStyle.backgroundColor,
      primaryCssVar: rootStyle.getPropertyValue('--core-primary').trim(),
      hasHorizontalOverflow: html.scrollWidth > window.innerWidth,
      headerHeight: headerRect?.height ?? 0,
      mainWidth: mainRect?.width ?? 0,
    };
  });
}

test.describe('Cross-Platform Theme & Layout Visual Contract', () => {
  test('switches light/dark modes and Cobalt/Sunset presets with real token & layout stability', async ({
    page,
  }) => {
    await page.goto('/users');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('html')).toHaveAttribute('data-primary', 'blue');

    const lightSnapshot = await readThemeStyles(page);
    expect(lightSnapshot.hasHorizontalOverflow).toBe(false);
    expect(lightSnapshot.headerHeight).toBeGreaterThan(40);
    expect(lightSnapshot.mainWidth).toBeGreaterThan(600);

    // Switch to Dark mode via ThemeCustomizer
    await page.getByRole('button', { name: '테마 설정' }).click();
    await page.getByRole('radio', { name: '다크 모드' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    const darkSnapshot = await readThemeStyles(page);
    expect(darkSnapshot.backgroundColor).not.toBe(lightSnapshot.backgroundColor);
    expect(darkSnapshot.hasHorizontalOverflow).toBe(false);

    // Switch preset to Cobalt
    await page.getByRole('button', { name: 'Default' }).click();
    await page.getByRole('button', { name: 'Cobalt' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-primary', 'indigo');

    const cobaltSnapshot = await readThemeStyles(page);
    expect(cobaltSnapshot.primaryCssVar).not.toBe(lightSnapshot.primaryCssVar);
    expect(cobaltSnapshot.hasHorizontalOverflow).toBe(false);

    // Switch preset to Sunset (while back on light mode for contrast parity)
    await page.getByRole('radio', { name: '라이트 모드' }).click();
    await page.getByRole('button', { name: 'Sunset' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-primary', 'amber');

    const sunsetSnapshot = await readThemeStyles(page);
    expect(sunsetSnapshot.primaryCssVar).not.toBe(cobaltSnapshot.primaryCssVar);
    expect(sunsetSnapshot.hasHorizontalOverflow).toBe(false);

    // Verify /settings also renders without overflow under Sunset preset
    await page.goto('/settings');
    await expect(page.locator('html')).toHaveAttribute('data-primary', 'amber');
    const settingsSnapshot = await readThemeStyles(page);
    expect(settingsSnapshot.hasHorizontalOverflow).toBe(false);
    expect(settingsSnapshot.mainWidth).toBeGreaterThan(600);

    // Cleanly reset theme back to default light
    await page.getByRole('button', { name: '테마 설정' }).click();
    await page.getByRole('button', { name: '초기화' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('html')).toHaveAttribute('data-primary', 'blue');
  });
});
