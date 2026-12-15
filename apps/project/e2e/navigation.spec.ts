import { expect, test } from '@playwright/test';

test.describe('Navigation, CommandPalette, Theme, and Health', () => {
  test('GET /api/health returns 200 OK with no-store header', async ({ request }) => {
    const response = await request.get('/api/health');
    expect(response.status()).toBe(200);
    expect(response.headers()['cache-control']).toBe('no-store');

    const body = (await response.json()) as {
      status: string;
      service: string;
      timestamp: string;
      uptimeSeconds: number;
    };
    expect(body.status).toBe('ok');
    expect(body.service).toBe('core-console');
    expect(Number.isNaN(Date.parse(body.timestamp))).toBe(false);
    expect(body.uptimeSeconds).toBeGreaterThanOrEqual(0);
  });

  test('redirects / to /users and navigates across routes via AppNav and CommandPalette', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/users$/);
    await expect(page.getByText('Core Console')).toBeVisible();

    const usersLink = page.getByRole('link', { name: '팀 멤버' });
    await expect(usersLink).toHaveAttribute('aria-current', 'page');

    await page.getByRole('link', { name: '설정' }).click();
    await expect(page).toHaveURL(/\/settings$/);
    await expect(page.getByRole('heading', { name: '좌석 및 기본 팀 정책' })).toBeVisible();

    await page.getByRole('link', { name: '제품 데모' }).click();
    await expect(page).toHaveURL(/\/demo$/);
    await expect(
      page.getByRole('heading', { name: '클릭 몇 번으로 끝나는 팀 권한 관리' }),
    ).toBeVisible();

    await page.getByRole('button', { name: '빠른 이동' }).click();
    const paletteDialog = page.getByRole('dialog');
    await expect(paletteDialog).toBeVisible();

    const searchInput = paletteDialog.getByRole('combobox');
    await searchInput.fill('청구');
    await paletteDialog.getByRole('option', { name: /구독 및 청구/ }).click();

    await expect(page).toHaveURL(/\/billing$/);
    await expect(page.getByRole('heading', { name: '구독 및 청구' })).toBeVisible();
  });

  test('customizes theme via Palette popover without transition lag and persists across reload', async ({
    page,
  }) => {
    await page.goto('/users');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('html')).toHaveAttribute('data-primary', 'blue');

    await page.getByRole('button', { name: '테마 설정' }).click();
    await page.getByRole('radio', { name: '다크 모드' }).click();

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('html')).not.toHaveAttribute('data-theme-switching');

    // Switch preset to Emerald and customize radius to 0.625rem (lg)
    await page.getByRole('button', { name: 'Default' }).click();
    await page.getByRole('button', { name: 'Emerald' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-primary', 'emerald');

    await page.getByRole('button', { name: /Radius/ }).click();
    await page.getByRole('button', { name: /0\.625rem/ }).click();
    await expect(page.locator('html')).toHaveAttribute('data-radius', 'lg');

    const storedTheme = await page.evaluate(() =>
      window.localStorage.getItem('core-console-theme'),
    );
    expect(storedTheme).toBe('dark');

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('html')).toHaveAttribute('data-primary', 'emerald');
    await expect(page.locator('html')).toHaveAttribute('data-radius', 'lg');

    // Reset customization back to default light theme so state stays clean
    await page.getByRole('button', { name: '테마 설정' }).click();
    await page.getByRole('button', { name: '초기화' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('html')).toHaveAttribute('data-primary', 'blue');
    await expect(page.locator('html')).toHaveAttribute('data-radius', 'md');
  });

  test('renders Korean 404 boundary page and navigates back to /users', async ({ page }) => {
    const response = await page.goto('/non-existent-route-check');
    expect(response?.status()).toBe(404);

    await expect(
      page.getByRole('heading', { name: '페이지를 찾을 수 없습니다' }),
    ).toBeVisible();

    await page.getByRole('link', { name: '팀 멤버로 이동' }).click();
    await expect(page).toHaveURL(/\/users$/);
    await expect(page.getByRole('heading', { name: '팀 멤버' })).toBeVisible();
  });
});
