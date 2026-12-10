import { expect, test } from '@playwright/test';

test.describe('Billing, Settings, and Demo', () => {
  test('/billing filters by payment status tab and opens account detail drawer', async ({ page }) => {
    await page.goto('/billing');

    await expect(page.getByRole('button', { name: '김서연' })).toBeVisible();
    await expect(page.getByRole('button', { name: '이도현' })).toBeVisible();

    await page.getByRole('tab', { name: /^결제 완료/ }).click();
    await expect(page.getByRole('button', { name: '김서연' })).toBeVisible();
    await expect(page.getByRole('button', { name: '이도현' })).not.toBeVisible();

    await page.getByRole('tab', { name: /^전체/ }).click();
    await expect(page.getByRole('button', { name: '이도현' })).toBeVisible();

    await page.getByRole('button', { name: '김서연' }).click();
    const drawer = page.getByRole('dialog', { name: '김서연 청구 상세' });
    await expect(drawer).toBeVisible();
    await expect(drawer.getByText('INV-2026-1201', { exact: true }).first()).toBeVisible();

    await drawer.getByRole('button', { name: '닫기', exact: true }).click();
    await expect(drawer).not.toBeVisible();
  });

  test('/settings updates seat limit policy and persists across reload', async ({ page }) => {
    await page.goto('/settings');

    const saveButton = page.getByRole('button', { name: '변경 사항 저장' });
    await expect(saveButton).toBeDisabled();

    const seatSlider = page.getByRole('slider', { name: '워크스페이스 최대 좌석 수' });
    const initialValue = Number(await seatSlider.getAttribute('aria-valuenow'));
    await seatSlider.focus();
    await seatSlider.press('ArrowRight');

    const expectedValue = initialValue + 5;
    await expect(seatSlider).toHaveAttribute('aria-valuenow', String(expectedValue));
    await expect(saveButton).toBeEnabled();

    await saveButton.click();
    await expect(page.getByText('워크스페이스 정책을 저장했습니다.')).toBeVisible();
    await expect(saveButton).toBeDisabled();

    await page.reload();
    await expect(
      page.getByRole('slider', { name: '워크스페이스 최대 좌석 수' }),
    ).toHaveAttribute('aria-valuenow', String(expectedValue));
  });

  test('/demo renders interactive showcase, switches themes, and replays', async ({ page }) => {
    await page.goto('/demo');

    await expect(
      page.getByRole('heading', { name: '클릭 몇 번으로 끝나는 팀 권한 관리' }),
    ).toBeVisible();

    await page.getByRole('tab', { name: 'Dark' }).click();
    await expect(page.getByRole('tab', { name: 'Dark' })).toHaveAttribute('aria-selected', 'true');

    await page.getByRole('tab', { name: 'Light' }).click();
    await expect(page.getByRole('tab', { name: 'Light' })).toHaveAttribute('aria-selected', 'true');

    await page.getByRole('button', { name: '다시 재생' }).click();
    await expect(
      page.getByRole('heading', { name: '클릭 몇 번으로 끝나는 팀 권한 관리' }),
    ).toBeVisible();
  });

  test('/billing changes account plan inside detail drawer and persists across reload', async ({
    page,
  }) => {
    await page.goto('/billing');

    await page.getByRole('button', { name: '김서연' }).click();
    const drawer = page.getByRole('dialog', { name: '김서연 청구 상세' });
    await expect(drawer).toBeVisible();

    await drawer.getByRole('combobox', { name: '김서연 구독 요금제' }).click();
    await page.getByRole('option', { name: 'Pro ($79/mo)' }).click();
    await drawer.getByRole('button', { name: '요금제 적용' }).click();

    await expect(page.getByText('요금제를 변경했습니다.')).toBeVisible();

    await page.reload();
    await page.getByRole('button', { name: '김서연' }).click();
    const reloadedDrawer = page.getByRole('dialog', { name: '김서연 청구 상세' });
    await expect(reloadedDrawer).toContainText('Pro');

    // Restore original Enterprise plan
    await reloadedDrawer.getByRole('combobox', { name: '김서연 구독 요금제' }).click();
    await page.getByRole('option', { name: 'Enterprise ($490/mo)' }).click();
    await reloadedDrawer.getByRole('button', { name: '요금제 적용' }).click();
    await expect(reloadedDrawer).toContainText('Enterprise');
  });

  test('/settings runs CSV bulk-import wizard end-to-end', async ({ page }) => {
    await page.goto('/settings');
    await expect(page.getByRole('heading', { name: 'CSV 멤버 일괄 초대' })).toBeVisible();
    await page.waitForLoadState('networkidle');

    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'team-batch.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('name,email\n홍길동,hong@example.com\n김철수,kim@example.com\n'),
    });

    await page.getByRole('button', { name: '다음 단계' }).click();
    await expect(page.getByText('team-batch.csv')).toBeVisible();

    await page.getByRole('button', { name: '일괄 초대 실행' }).click();
    await expect(
      page.getByText(/team-batch\.csv.*일괄 초대 등록이 완료되었습니다\./),
    ).toBeVisible();

    await page.reload();
    await expect(page.getByText(/최근 일괄 초대: team-batch\.csv/)).toBeVisible();
  });
});
