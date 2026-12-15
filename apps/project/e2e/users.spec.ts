import { expect, test } from '@playwright/test';

test.describe('User Management (/users)', () => {
  test('renders initial SSR members and supports search filtering', async ({ page }) => {
    await page.goto('/users');

    await expect(page.getByRole('button', { name: '김서연', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: '이도현', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: '박지우', exact: true })).toBeVisible();

    const searchInput = page.getByLabel('팀 멤버 검색');
    await searchInput.fill('이도현');

    await expect(page.getByRole('button', { name: '이도현', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: '김서연', exact: true })).not.toBeVisible();

    await page.getByRole('button', { name: '검색어 지우기' }).click();
    await expect(page.getByRole('button', { name: '김서연', exact: true })).toBeVisible();
  });

  test('validates invite form, invites a new member, and opens detail drawer', async ({ page }) => {
    await page.goto('/users');

    await page.getByRole('button', { name: '멤버 초대' }).click();
    const inviteDialog = page.getByRole('dialog', { name: '새 멤버 초대' });
    await expect(inviteDialog).toBeVisible();

    // Empty submit triggers client-side field validation
    await inviteDialog.getByRole('button', { name: '초대 보내기' }).click();
    await expect(inviteDialog.getByText('이름을 입력해 주세요.')).toBeVisible();
    await expect(inviteDialog.getByText('올바른 이메일 주소를 입력해 주세요.')).toBeVisible();
    await expect(
      inviteDialog.getByText('초대 권한 및 보안 정책에 동의해 주세요.'),
    ).toBeVisible();

    const stamp = Date.now();
    const uniqueName = `테스터_${stamp}`;
    const uniqueEmail = `e2e-${stamp}@example.com`;

    await inviteDialog.getByPlaceholder('홍길동').fill(uniqueName);
    await inviteDialog.getByPlaceholder('hong@example.com').fill(uniqueEmail);
    await inviteDialog
      .getByRole('checkbox', { name: '초대 권한 및 보안 정책에 동의합니다' })
      .click();
    await inviteDialog.getByRole('button', { name: '초대 보내기' }).click();

    await expect(inviteDialog).not.toBeVisible();

    // Filter by uniqueName so the test stays resilient across retries/pagination
    await page.getByLabel('팀 멤버 검색').fill(uniqueName);
    await expect(page.getByRole('button', { name: uniqueName, exact: true })).toBeVisible();

    // Persists in server mock store across full reload
    await page.reload();
    await page.getByLabel('팀 멤버 검색').fill(uniqueName);
    await expect(page.getByRole('button', { name: uniqueName, exact: true })).toBeVisible();

    // Open and close detail drawer
    await page.getByRole('button', { name: uniqueName, exact: true }).click();
    const detailDrawer = page.getByRole('dialog', { name: `${uniqueName} 상세 정보` });
    await expect(detailDrawer).toBeVisible();
    await expect(detailDrawer.getByText(uniqueEmail).first()).toBeVisible();

    await detailDrawer.getByRole('button', { name: '닫기', exact: true }).click();
    await expect(detailDrawer).not.toBeVisible();
  });

  test('changes member role, suspends via AlertDialog, and reactivates account', async ({
    page,
  }) => {
    await page.goto('/users');
    await page.getByLabel('팀 멤버 검색').fill('이도현');

    const roleSelect = page.getByRole('combobox', { name: '이도현 권한' });
    await roleSelect.click();
    await page.getByRole('option', { name: '일반 멤버' }).click();
    await expect(page.getByText('권한이 변경되었습니다.')).toBeVisible();

    await page.reload();
    await page.getByLabel('팀 멤버 검색').fill('이도현');
    await expect(page.getByRole('combobox', { name: '이도현 권한' })).toContainText('일반 멤버');

    // Restore original manager role
    await page.getByRole('combobox', { name: '이도현 권한' }).click();
    await page.getByRole('option', { name: '매니저' }).click();
    await expect(page.getByRole('combobox', { name: '이도현 권한' })).toContainText('매니저');

    // Suspend via DropdownMenu + AlertDialog
    await page.getByRole('button', { name: '이도현 작업' }).click();
    await page.getByRole('menuitem', { name: '계정 정지' }).click();

    const alertDialog = page.getByRole('alertdialog', { name: '이도현님의 계정을 정지할까요?' });
    await expect(alertDialog).toBeVisible();
    await alertDialog.getByRole('button', { name: '계정 정지' }).click();
    await expect(alertDialog).not.toBeVisible();

    await expect(page.getByText('멤버 계정을 정지했습니다.')).toBeVisible();
    await expect(page.getByText('정지', { exact: true }).first()).toBeVisible();

    // Reactivate account to keep store clean across retries
    await page.getByRole('button', { name: '이도현 작업' }).click();
    await page.getByRole('menuitem', { name: '계정 다시 활성화' }).click();
    await expect(page.getByText('멤버 계정을 다시 활성화했습니다.')).toBeVisible();
    await expect(page.getByText('활성', { exact: true }).first()).toBeVisible();
  });

  test('persists query filters in URL across full reload', async ({ page }) => {
    await page.goto('/users');

    await page.getByRole('combobox', { name: '역할' }).click();
    await page.getByRole('option', { name: '매니저' }).click();
    await page.getByLabel('팀 멤버 검색').fill('이도현');

    await expect(page).toHaveURL(/role=manager/);
    await expect(page).toHaveURL(/q=/);

    await page.reload();

    await expect(page.getByLabel('팀 멤버 검색')).toHaveValue('이도현');
    await expect(page.getByRole('button', { name: '이도현', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: '김서연', exact: true })).not.toBeVisible();
  });

  test('supports Shift+Click multi-select bulk role change via /api/users/bulk and column visibility toggle', async ({
    page,
  }) => {
    await page.goto('/users');

    // Toggle column visibility for 가입일
    await page.getByRole('button', { name: '컬럼 설정' }).click();
    await page.getByRole('checkbox', { name: '가입일' }).click();
    await expect(page.getByRole('columnheader', { name: '가입일' })).not.toBeVisible();

    await page.getByRole('button', { name: '전체 표시' }).click();
    await expect(page.getByRole('columnheader', { name: '가입일' })).toBeVisible();
    await page.keyboard.press('Escape');

    // Select 이도현 + 박지우 via Shift+Click
    await page.getByRole('checkbox', { name: '이도현 선택' }).click();
    await page.getByRole('checkbox', { name: '박지우 선택' }).click({ modifiers: ['Shift'] });

    const bulkRegion = page.getByRole('region', { name: '선택된 멤버 일괄 작업' });
    await expect(bulkRegion).toBeVisible();
    await expect(bulkRegion).toContainText('2명 선택됨');

    const bulkResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/users/bulk') && res.request().method() === 'POST',
    );
    await bulkRegion.getByRole('button', { name: '역할 일괄 변경' }).click();
    await page.getByRole('menuitem', { name: '매니저(으)로 변경' }).click();
    const bulkResponse = await bulkResponsePromise;
    expect(bulkResponse.status()).toBe(200);

    await expect(page.getByText('2명의 역할을 변경했습니다.')).toBeVisible();
    await expect(page.getByRole('combobox', { name: '박지우 권한' })).toContainText('매니저');

    // Restore 박지우 original member role to keep mock store clean across retries
    await page.getByRole('combobox', { name: '박지우 권한' }).click();
    await page.getByRole('option', { name: '일반 멤버' }).click();
    await expect(page.getByRole('combobox', { name: '박지우 권한' })).toContainText('일반 멤버');
  });
});
