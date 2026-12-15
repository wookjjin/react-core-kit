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
    await expect(sessionRes.json()).resolves.toMatchObject({
      authenticated: true,
      user: { role: 'admin', isDemoFallback: true },
    });
  });
});
