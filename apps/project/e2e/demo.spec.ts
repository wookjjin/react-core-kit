import { expect, test } from '@playwright/test';

test.describe('Product Demo (/demo)', () => {
  test('switches demo theme, replays stage, and streams live SSE audit events', async ({
    page,
  }) => {
    await page.goto('/demo');

    await expect(
      page.getByRole('heading', { name: '클릭 몇 번으로 끝나는 팀 권한 관리' }),
    ).toBeVisible();

    const darkTab = page.getByRole('tab', { name: 'Dark' });
    await darkTab.click();
    await expect(darkTab).toHaveAttribute('aria-selected', 'true');

    const lightTab = page.getByRole('tab', { name: 'Light' });
    await lightTab.click();
    await expect(lightTab).toHaveAttribute('aria-selected', 'true');

    await page.getByRole('button', { name: '다시 재생' }).click();

    const sseSection = page.getByRole('region', { name: '실시간 감사 로그 스트림 (SSE)' });
    await expect(sseSection).toBeVisible();
    await expect(sseSection.getByText('대기 중')).toBeVisible();

    await sseSection.getByRole('button', { name: '스트림 시작' }).click();

    await expect(sseSection.getByText('완료', { exact: true }).first()).toBeVisible({
      timeout: 10_000,
    });
    await expect(sseSection.getByText('실시간 감사 스트림 배치 완료')).toBeVisible();
    await expect(sseSection.getByText('Last-Event-ID: 5 · 수신 5건')).toBeVisible();

    await sseSection.getByRole('button', { name: '초기화' }).click();
    await expect(sseSection.getByText('아직 수신된 스트림 이벤트가 없습니다')).toBeVisible();
    await expect(sseSection.getByText('대기 중')).toBeVisible();
  });

  test('renders reduced-motion poster cleanly without overflow or console errors', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/demo');

    await expect(
      page.getByRole('heading', { name: '클릭 몇 번으로 끝나는 팀 권한 관리' }),
    ).toBeVisible();
    await expect(page.getByText('권한 요약')).toBeVisible();

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);
    expect(pageErrors).toEqual([]);
  });
});
