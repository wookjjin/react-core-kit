import { NextResponse } from 'next/server';
import { afterEach, describe, expect, it } from 'vitest';
import {
  getOrCreateRequestId,
  REQUEST_ID_HEADER,
  type StructuredApiLog,
  withApiObservability,
} from './observability';
import {
  checkRateLimit,
  resetRateLimiterForTests,
  verifySameOrigin,
} from './security';

describe('API CSRF Guard, Sliding-Window Rate Limiter & Observability', () => {
  afterEach(() => {
    resetRateLimiterForTests();
  });

  it('enforces same-origin Origin / Referer headers on mutating requests', async () => {
    expect(
      verifySameOrigin(
        new Request('https://console.example.com/api/users', {
          method: 'POST',
          headers: {
            host: 'console.example.com',
            origin: 'https://console.example.com',
          },
        }),
      ),
    ).toEqual({ ok: true });

    // Server/CLI calls omitting both Origin & Referer remain valid
    expect(
      verifySameOrigin(
        new Request('https://console.example.com/api/users', {
          method: 'POST',
          headers: { host: 'console.example.com' },
        }),
      ),
    ).toEqual({ ok: true });

    const crossOrigin = verifySameOrigin(
      new Request('https://console.example.com/api/users', {
        method: 'POST',
        headers: {
          host: 'console.example.com',
          origin: 'https://evil.example',
        },
      }),
    );
    expect(crossOrigin.ok).toBe(false);
    if (!crossOrigin.ok) {
      expect(crossOrigin.response.status).toBe(403);
      await expect(crossOrigin.response.json()).resolves.toMatchObject({
        code: 'CSRF_ORIGIN_MISMATCH',
      });
    }

    const crossReferer = verifySameOrigin(
      new Request('https://console.example.com/api/users', {
        method: 'POST',
        headers: {
          host: 'console.example.com',
          referer: 'https://attacker.example/form',
        },
      }),
    );
    expect(crossReferer.ok).toBe(false);
  });

  it('enforces sliding-window rate limits with Retry-After and resets after window expires', async () => {
    const req = () =>
      new Request('http://127.0.0.1/api/auth/session', {
        method: 'POST',
        headers: { 'x-forwarded-for': '203.0.113.10' },
      });

    const r1 = checkRateLimit(req(), {
      bucket: 'auth-test',
      limit: 2,
      windowMs: 10_000,
      nowMs: 1_000,
    });
    expect(r1.ok).toBe(true);
    expect(r1.headers['X-RateLimit-Remaining']).toBe('1');

    const r2 = checkRateLimit(req(), {
      bucket: 'auth-test',
      limit: 2,
      windowMs: 10_000,
      nowMs: 2_000,
    });
    expect(r2.ok).toBe(true);
    expect(r2.headers['X-RateLimit-Remaining']).toBe('0');

    const r3 = checkRateLimit(req(), {
      bucket: 'auth-test',
      limit: 2,
      windowMs: 10_000,
      nowMs: 3_000,
    });
    expect(r3.ok).toBe(false);
    if (!r3.ok) {
      expect(r3.response.status).toBe(429);
      expect(r3.headers['Retry-After']).toBe('8');
      await expect(r3.response.json()).resolves.toMatchObject({ code: 'RATE_LIMITED' });
    }

    // Window slides past 1_000 after 11_001ms
    const r4 = checkRateLimit(req(), {
      bucket: 'auth-test',
      limit: 2,
      windowMs: 10_000,
      nowMs: 11_001,
    });
    expect(r4.ok).toBe(true);
  });

  it('attaches x-request-id, emits structured logs, and blocks cross-origin before handler execution', async () => {
    const logs: StructuredApiLog[] = [];
    let handlerCalled = false;

    const handler = withApiObservability(
      {
        route: '/api/users',
        mutating: true,
        onLog: (entry) => logs.push(entry),
      },
      async (_req, _ctx, meta) => {
        handlerCalled = true;
        return NextResponse.json({ trace: meta.requestId }, { status: 201 });
      },
    );

    const blockedRes = await handler(
      new Request('https://console.example.com/api/users', {
        method: 'POST',
        headers: {
          host: 'console.example.com',
          origin: 'https://evil.example',
          [REQUEST_ID_HEADER]: 'req-csrf-123',
        },
      }),
    );
    expect(handlerCalled).toBe(false);
    expect(blockedRes.status).toBe(403);
    expect(blockedRes.headers.get(REQUEST_ID_HEADER)).toBe('req-csrf-123');
    expect(logs[0]).toMatchObject({
      level: 'warn',
      requestId: 'req-csrf-123',
      method: 'POST',
      route: '/api/users',
      status: 403,
    });

    const okRes = await handler(
      new Request('https://console.example.com/api/users', {
        method: 'POST',
        headers: {
          host: 'console.example.com',
          origin: 'https://console.example.com',
        },
      }),
    );
    expect(handlerCalled).toBe(true);
    expect(okRes.status).toBe(201);
    const assignedId = okRes.headers.get(REQUEST_ID_HEADER);
    expect(assignedId).toBeTruthy();
    expect(logs[1]).toMatchObject({
      level: 'info',
      requestId: assignedId,
      method: 'POST',
      route: '/api/users',
      status: 201,
    });

    expect(
      getOrCreateRequestId(
        new Request('http://127.0.0.1/api/health', {
          headers: { [REQUEST_ID_HEADER]: 'bad header with spaces!!' },
        }),
      ),
    ).toMatch(/^[0-9a-f-]{36}$/i);
  });
});
