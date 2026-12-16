import { NextResponse } from 'next/server';

const STORE_KEY = '__coreConsoleRateLimitStore' as const;
const MAX_TRACKED_KEYS = 1000;

const globalHost = globalThis as typeof globalThis & {
  [STORE_KEY]?: Map<string, number[]>;
};

function getRateLimitStore(): Map<string, number[]> {
  if (!globalHost[STORE_KEY]) {
    globalHost[STORE_KEY] = new Map<string, number[]>();
  }
  return globalHost[STORE_KEY];
}

export function resetRateLimiterForTests(): void {
  getRateLimitStore().clear();
}

export type CsrfCheckResult =
  | { ok: true }
  | { ok: false; response: NextResponse<{ code: string; message: string }> };

function resolveExpectedHost(request: Request): string | null {
  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const rawHost = forwardedHost || request.headers.get('host')?.split(',')[0]?.trim();
  if (rawHost) {
    return rawHost.toLowerCase();
  }
  try {
    return new URL(request.url).host.toLowerCase();
  } catch {
    return null;
  }
}

function extractHeaderHost(rawUrl: string): string | null {
  if (!rawUrl || rawUrl === 'null') {
    return null;
  }
  try {
    return new URL(rawUrl).host.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Verifies same-origin `Origin` / `Referer` headers on mutating API requests.
 * Requests omitting both headers (internal server-to-server/CLI/unit calls) are allowed.
 */
export function verifySameOrigin(request: Request): CsrfCheckResult {
  const expectedHost = resolveExpectedHost(request);
  if (!expectedHost) {
    return {
      ok: false,
      response: NextResponse.json(
        { code: 'CSRF_ORIGIN_MISMATCH', message: '허용되지 않은 출처의 요청입니다.' },
        { status: 403 },
      ),
    };
  }

  const originHeader = request.headers.get('origin');
  if (originHeader !== null) {
    const originHost = extractHeaderHost(originHeader);
    if (!originHost || originHost !== expectedHost) {
      return {
        ok: false,
        response: NextResponse.json(
          { code: 'CSRF_ORIGIN_MISMATCH', message: '허용되지 않은 출처의 요청입니다.' },
          { status: 403 },
        ),
      };
    }
    return { ok: true };
  }

  const refererHeader = request.headers.get('referer');
  if (refererHeader !== null) {
    const refererHost = extractHeaderHost(refererHeader);
    if (!refererHost || refererHost !== expectedHost) {
      return {
        ok: false,
        response: NextResponse.json(
          { code: 'CSRF_ORIGIN_MISMATCH', message: '허용되지 않은 출처의 요청입니다.' },
          { status: 403 },
        ),
      };
    }
  }

  return { ok: true };
}

export interface RateLimitOptions {
  bucket: string;
  limit: number;
  windowMs: number;
  nowMs?: number;
}

export type RateLimitResult =
  | { ok: true; headers: Record<string, string> }
  | {
      ok: false;
      headers: Record<string, string>;
      response: NextResponse<{ code: string; message: string }>;
    };

function extractClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (forwarded) return forwarded;
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'local';
}

/** In-memory sliding-window rate limiter keyed by bucket + client IP. */
export function checkRateLimit(
  request: Request,
  options: RateLimitOptions,
): RateLimitResult {
  const now = options.nowMs ?? Date.now();
  const cutoff = now - options.windowMs;
  const key = `${options.bucket}:${extractClientIp(request)}`;
  const store = getRateLimitStore();

  if (!store.has(key) && store.size >= MAX_TRACKED_KEYS) {
    const oldestKey = store.keys().next().value;
    if (oldestKey !== undefined) {
      store.delete(oldestKey);
    }
  }

  const existing = store.get(key) ?? [];
  const active = existing.filter((ts) => ts > cutoff);

  const resetEpochSec = Math.ceil((now + options.windowMs) / 1000);

  if (active.length >= options.limit) {
    store.set(key, active);
    const oldestActive = active[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldestActive + options.windowMs - now) / 1000));
    const headers = {
      'X-RateLimit-Limit': String(options.limit),
      'X-RateLimit-Remaining': '0',
      'X-RateLimit-Reset': String(resetEpochSec),
      'Retry-After': String(retryAfterSec),
    };
    return {
      ok: false,
      headers,
      response: NextResponse.json(
        { code: 'RATE_LIMITED', message: '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.' },
        { status: 429, headers },
      ),
    };
  }

  active.push(now);
  store.set(key, active);

  const remaining = Math.max(0, options.limit - active.length);
  return {
    ok: true,
    headers: {
      'X-RateLimit-Limit': String(options.limit),
      'X-RateLimit-Remaining': String(remaining),
      'X-RateLimit-Reset': String(resetEpochSec),
    },
  };
}
