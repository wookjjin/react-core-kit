import { afterEach, describe, expect, it } from 'vitest';
import { DELETE as clearSession, GET as getSession, POST as switchSession } from '@/app/api/auth/session/route';
import { PATCH as updateBillingPlan } from '@/app/api/billing/[id]/plan/route';
import { PATCH as updateSettings } from '@/app/api/settings/route';
import { POST as createUser } from '@/app/api/users/route';
import {
  SESSION_COOKIE_NAME,
  createDemoSessionForRole,
  resolveSessionFromCookieValue,
  signSessionToken,
  verifySessionToken,
} from './auth';

describe('HMAC Session Auth & RBAC Guard', () => {
  const originalRequireAuth = process.env.REQUIRE_AUTH;
  const originalNodeEnv = process.env.NODE_ENV;
  const originalSecret = process.env.SESSION_SECRET;

  afterEach(() => {
    if (originalRequireAuth === undefined) {
      delete process.env.REQUIRE_AUTH;
    } else {
      process.env.REQUIRE_AUTH = originalRequireAuth;
    }
    if (originalNodeEnv === undefined) {
      delete (process.env as Record<string, string | undefined>).NODE_ENV;
    } else {
      (process.env as Record<string, string | undefined>).NODE_ENV = originalNodeEnv;
    }
    if (originalSecret === undefined) {
      delete process.env.SESSION_SECRET;
    } else {
      process.env.SESSION_SECRET = originalSecret;
    }
  });

  it('signs and verifies session tokens while rejecting tampered signatures', () => {
    const token = signSessionToken(createDemoSessionForRole('manager'));
    expect(verifySessionToken(token)).toEqual({
      userId: 'usr_2',
      name: '이도현',
      role: 'manager',
    });

    const [payload] = token.split('.');
    expect(verifySessionToken(`${payload}.tampered-sig`)).toBeNull();
    expect(verifySessionToken('malformed-token')).toBeNull();
  });

  it('returns 401 UNAUTHORIZED on tampered cookie or missing cookie under REQUIRE_AUTH=true', async () => {
    const tamperedReq = new Request('http://127.0.0.1/api/settings', {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        cookie: `${SESSION_COOKIE_NAME}=invalid.signature`,
      },
      body: JSON.stringify({
        seatLimit: 25,
        alertThresholdPct: 80,
        defaultTeams: ['platform'],
      }),
    });

    const tamperedRes = await updateSettings(tamperedReq);
    expect(tamperedRes.status).toBe(401);
    await expect(tamperedRes.json()).resolves.toMatchObject({ code: 'UNAUTHORIZED' });

    process.env.REQUIRE_AUTH = 'true';
    const noCookieRes = await getSession(new Request('http://127.0.0.1/api/auth/session'));
    expect(noCookieRes.status).toBe(401);
    await expect(noCookieRes.json()).resolves.toMatchObject({ code: 'UNAUTHORIZED' });
  });

  it('enforces RBAC roles across billing, settings, and users routes', async () => {
    const memberToken = signSessionToken(createDemoSessionForRole('member'));
    const managerToken = signSessionToken(createDemoSessionForRole('manager'));

    const memberBillingRes = await updateBillingPlan(
      new Request('http://127.0.0.1/api/billing/bil_101/plan', {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          cookie: `${SESSION_COOKIE_NAME}=${encodeURIComponent(memberToken)}`,
        },
        body: JSON.stringify({ plan: 'Pro' }),
      }),
      { params: Promise.resolve({ id: 'bil_101' }) },
    );
    expect(memberBillingRes.status).toBe(403);
    await expect(memberBillingRes.json()).resolves.toMatchObject({ code: 'FORBIDDEN' });

    const memberSettingsRes = await updateSettings(
      new Request('http://127.0.0.1/api/settings', {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          cookie: `${SESSION_COOKIE_NAME}=${encodeURIComponent(memberToken)}`,
        },
        body: JSON.stringify({
          seatLimit: 30,
          alertThresholdPct: 80,
          defaultTeams: ['platform'],
        }),
      }),
    );
    expect(memberSettingsRes.status).toBe(403);

    // manager is rejected on billing (admin-only), but allowed into user route validation
    const managerBillingRes = await updateBillingPlan(
      new Request('http://127.0.0.1/api/billing/bil_101/plan', {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          cookie: `${SESSION_COOKIE_NAME}=${encodeURIComponent(managerToken)}`,
        },
        body: JSON.stringify({ plan: 'Pro' }),
      }),
      { params: Promise.resolve({ id: 'bil_101' }) },
    );
    expect(managerBillingRes.status).toBe(403);

    const managerUsersRes = await createUser(
      new Request('http://127.0.0.1/api/users', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: `${SESSION_COOKIE_NAME}=${encodeURIComponent(managerToken)}`,
        },
        body: JSON.stringify({ name: '', email: 'a@example.com', role: 'member' }),
      }),
    );
    // Passes RBAC (not 403), fails Zod payload check (400 INVALID_NAME)
    expect(managerUsersRes.status).toBe(400);
    await expect(managerUsersRes.json()).resolves.toMatchObject({ code: 'INVALID_NAME' });
  });

  it('issues and clears signed HttpOnly session cookie via /api/auth/session', async () => {
    const issueRes = await switchSession(
      new Request('http://127.0.0.1/api/auth/session', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ role: 'member' }),
      }),
    );
    expect(issueRes.status).toBe(200);
    const setCookie = issueRes.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain(`${SESSION_COOKIE_NAME}=`);
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('SameSite=Lax');

    const body = (await issueRes.json()) as { authenticated: boolean; user: { role: string } };
    expect(body.authenticated).toBe(true);
    expect(body.user.role).toBe('member');

    const clearRes = await clearSession(
      new Request('http://127.0.0.1/api/auth/session', { method: 'DELETE' }),
    );
    expect(clearRes.status).toBe(200);
    expect(clearRes.headers.get('set-cookie')).toContain('Max-Age=0');
  });

  it('rejects expired session tokens via exp claim verification', () => {
    const token = signSessionToken(createDemoSessionForRole('admin'), {
      nowMs: 1_000,
      ttlMs: 5_000,
    });

    expect(verifySessionToken(token, 5_999)).toEqual({
      userId: 'usr_1',
      name: '김서연',
      role: 'admin',
    });
    expect(verifySessionToken(token, 6_000)).toBeNull();
    expect(verifySessionToken(token, 6_500)).toBeNull();

    expect(resolveSessionFromCookieValue(token, 5_999)).toEqual({
      userId: 'usr_1',
      name: '김서연',
      role: 'admin',
      isDemoFallback: false,
    });
    expect(resolveSessionFromCookieValue(token, 7_000)).toBeNull();
    expect(resolveSessionFromCookieValue(null, 7_000)).toMatchObject({
      role: 'admin',
      isDemoFallback: true,
    });
  });

  it('fails fast in production when REQUIRE_AUTH=true without a strong SESSION_SECRET', () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
    process.env.REQUIRE_AUTH = 'true';
    delete process.env.SESSION_SECRET;

    expect(() => signSessionToken(createDemoSessionForRole('admin'))).toThrow(/SESSION_SECRET/);

    process.env.SESSION_SECRET = 'too-short-secret';
    expect(() => signSessionToken(createDemoSessionForRole('admin'))).toThrow(/SESSION_SECRET/);

    process.env.SESSION_SECRET = '0123456789abcdef0123456789abcdef';
    const token = signSessionToken(createDemoSessionForRole('manager'));
    expect(verifySessionToken(token)).toMatchObject({ role: 'manager' });
  });
});
