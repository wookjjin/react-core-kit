import { expect, test } from '@playwright/test';

test.describe('Security Headers, SSR Billing, and Session RBAC', () => {
  test('emits CSP, security headers, and SSR billing content without initial fetch waterfall', async ({
    page,
  }) => {
    let clientBillingFetches = 0;
    page.on('request', (req) => {
      if (req.url().includes('/api/billing') && req.method() === 'GET') {
        clientBillingFetches += 1;
      }
    });

    const response = await page.goto('/billing');
    expect(response?.status()).toBe(200);

    const headers = response?.headers() ?? {};
    expect(headers['x-request-id']).toBeTruthy();
    expect(headers['content-security-policy']).toContain("default-src 'self'");
    expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['x-content-type-options']).toBe('nosniff');
    if (process.env.CI) {
      expect(headers['strict-transport-security']).toContain('max-age=63072000');
    }

    await expect(page.getByRole('button', { name: '김서연' })).toBeVisible();
    expect(clientBillingFetches).toBe(0);
  });

  test('enforces signed session RBAC across /api/auth/session and protected mutations', async ({
    request,
  }) => {
    const switchRes = await request.post('/api/auth/session', {
      data: { role: 'member' },
    });
    expect(switchRes.status()).toBe(200);
    const switchBody = (await switchRes.json()) as {
      authenticated: boolean;
      user: { role: string };
    };
    expect(switchBody.authenticated).toBe(true);
    expect(switchBody.user.role).toBe('member');

    const forbiddenPlanRes = await request.patch('/api/billing/bil_101/plan', {
      data: { plan: 'Pro' },
    });
    expect(forbiddenPlanRes.status()).toBe(403);
    await expect(forbiddenPlanRes.json()).resolves.toMatchObject({ code: 'FORBIDDEN' });

    const forbiddenBulkRes = await request.post('/api/users/bulk', {
      data: { action: 'role', ids: ['usr_2'], role: 'member' },
    });
    expect(forbiddenBulkRes.status()).toBe(403);
    await expect(forbiddenBulkRes.json()).resolves.toMatchObject({ code: 'FORBIDDEN' });

    const clearRes = await request.delete('/api/auth/session');
    expect(clearRes.status()).toBe(200);

    const sessionRes = await request.get('/api/auth/session');
    expect(sessionRes.status()).toBe(200);
    expect(sessionRes.headers()['x-request-id']).toBeTruthy();
    await expect(sessionRes.json()).resolves.toMatchObject({
      authenticated: true,
      user: { role: 'admin', isDemoFallback: true },
    });
  });

  test('blocks cross-origin mutations with 403 CSRF_ORIGIN_MISMATCH', async ({ request }) => {
    const res = await request.post('/api/users', {
      headers: {
        origin: 'https://evil.example',
      },
      data: {
        name: '공격자',
        email: 'csrf@example.com',
        role: 'member',
      },
    });
    expect(res.status()).toBe(403);
    expect(res.headers()['x-request-id']).toBeTruthy();
    await expect(res.json()).resolves.toMatchObject({ code: 'CSRF_ORIGIN_MISMATCH' });
  });

  test('switches session persona via SessionSwitcher UI and updates console RBAC guards', async ({
    page,
  }) => {
    await page.goto('/users');

    // Switch to member -> read-only /users
    await page.getByRole('button', { name: '세션 역할 전환' }).click();
    await page.getByRole('button', { name: /일반 멤버/ }).click();
    await expect(page.getByText(/읽기 전용 세션\(일반 멤버\)/)).toBeVisible();
    await expect(page.getByRole('button', { name: '멤버 초대' })).toBeDisabled();

    // Navigate to /billing -> read-only banner
    await page.getByRole('link', { name: '구독 및 청구' }).click();
    await expect(page.getByText(/구독 요금제 변경은 관리자\(Admin\)/)).toBeVisible();

    // Switch to manager -> /users editable, /billing remains read-only
    await page.getByRole('button', { name: '세션 역할 전환' }).click();
    await page.getByRole('button', { name: /매니저/ }).click();
    await expect(page.getByText(/구독 요금제 변경은 관리자\(Admin\)/)).toBeVisible();

    await page.getByRole('link', { name: '팀 멤버' }).click();
    await expect(page.getByRole('button', { name: '멤버 초대' })).toBeEnabled();

    // Restore default demo admin session to leave browser state clean
    await page.getByRole('button', { name: '세션 역할 전환' }).click();
    await page.getByRole('button', { name: '데모 기본(관리자)으로 복구' }).click();
    await expect(page.getByText('기본 데모 세션(관리자)으로 복구했습니다.')).toBeVisible();
  });

  test('records audit log entries on mutations and supports /demo Live SSE mode', async ({
    page,
    request,
  }) => {
    // Perform a reversible user role mutation and restore it cleanly
    const patchRes = await request.patch('/api/users/usr_2/role', {
      data: { role: 'admin' },
    });
    expect(patchRes.status()).toBe(200);
    const patchRequestId = patchRes.headers()['x-request-id'];
    expect(patchRequestId).toBeTruthy();

    const restoreRes = await request.patch('/api/users/usr_2/role', {
      data: { role: 'manager' },
    });
    expect(restoreRes.status()).toBe(200);

    const auditRes = await request.get('/api/audit-logs?resource=users&limit=5');
    expect(auditRes.status()).toBe(200);
    const auditBody = (await auditRes.json()) as {
      items: Array<{ resource: string; target: string; action: string; requestId: string | null }>;
      storage: string;
    };
    expect(['memory', 'sqlite', 'postgres']).toContain(auditBody.storage);
    expect(
      auditBody.items.some(
        (entry) =>
          entry.resource === 'users' &&
          entry.target === 'usr_2' &&
          entry.requestId === patchRequestId,
      ),
    ).toBe(true);

    // Switch /demo SSE panel to Live mode and verify stream connects cleanly
    await page.goto('/demo');
    const liveButton = page.getByRole('button', { name: '실시간 구독(Live)' });
    await liveButton.click();
    await expect(liveButton).toHaveAttribute('aria-pressed', 'true');

    await page.getByRole('button', { name: '스트림 시작' }).click();
    await expect(page.getByText('usr_2').first()).toBeVisible();
    await page.getByRole('button', { name: '중단' }).click();
  });
});
