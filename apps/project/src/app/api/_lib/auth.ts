import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import {
  createDemoSessionForRole as createSharedDemoSession,
  SESSION_COOKIE_NAME,
  type ConsoleSession,
  type SessionRole,
} from '@/shared/lib';

export { SESSION_COOKIE_NAME, type ConsoleSession, type SessionRole };

export const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const MIN_PRODUCTION_SECRET_LENGTH = 32;
const DEV_FALLBACK_SECRET = 'core-console-dev-session-secret';

interface SignedSessionPayload {
  userId: string;
  name: string;
  role: SessionRole;
  iat: number;
  exp: number;
}

const VALID_ROLES = new Set<SessionRole>(['admin', 'manager', 'member']);

function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (process.env.NODE_ENV === 'production' && process.env.REQUIRE_AUTH === 'true') {
    if (
      !configured ||
      configured.length < MIN_PRODUCTION_SECRET_LENGTH ||
      configured === DEV_FALLBACK_SECRET
    ) {
      throw new Error(
        `SESSION_SECRET must be configured (>= ${MIN_PRODUCTION_SECRET_LENGTH} chars) in production when REQUIRE_AUTH=true.`,
      );
    }
    return configured;
  }

  return configured || DEV_FALLBACK_SECRET;
}

function hmacSign(encodedPayload: string): string {
  return createHmac('sha256', getSessionSecret())
    .update(encodedPayload)
    .digest('base64url');
}

export function createDemoSessionForRole(
  role: SessionRole,
): Omit<ConsoleSession, 'isDemoFallback'> {
  const session = createSharedDemoSession(role, false);
  return {
    userId: session.userId,
    name: session.name,
    role: session.role,
  };
}

/** Signs session claims with HMAC-SHA256 (`iat` + `exp`) for HttpOnly cookie storage. */
export function signSessionToken(
  session: Omit<ConsoleSession, 'isDemoFallback'>,
  options?: { ttlMs?: number; nowMs?: number },
): string {
  const iat = options?.nowMs ?? Date.now();
  const ttlMs = options?.ttlMs ?? SESSION_TTL_MS;
  const payload: SignedSessionPayload = {
    userId: session.userId,
    name: session.name,
    role: session.role,
    iat,
    exp: iat + ttlMs,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = hmacSign(encodedPayload);
  return `${encodedPayload}.${signature}`;
}

/** Verifies HMAC-SHA256 signature and `exp` deadline using constant-time comparison. */
export function verifySessionToken(
  token: string,
  nowMs = Date.now(),
): Omit<ConsoleSession, 'isDemoFallback'> | null {
  const parts = token.split('.');
  if (parts.length !== 2) {
    return null;
  }

  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) {
    return null;
  }

  const expectedSignature = hmacSign(encodedPayload);
  const sigBuf = Buffer.from(signature, 'utf8');
  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const raw = Buffer.from(encodedPayload, 'base64url').toString('utf8');
    const parsed = JSON.parse(raw) as Partial<SignedSessionPayload>;
    if (
      typeof parsed.userId !== 'string' ||
      !parsed.userId ||
      typeof parsed.name !== 'string' ||
      !parsed.name ||
      typeof parsed.role !== 'string' ||
      !VALID_ROLES.has(parsed.role as SessionRole) ||
      typeof parsed.iat !== 'number' ||
      !Number.isFinite(parsed.iat) ||
      typeof parsed.exp !== 'number' ||
      !Number.isFinite(parsed.exp) ||
      parsed.exp <= parsed.iat ||
      nowMs >= parsed.exp
    ) {
      return null;
    }

    return {
      userId: parsed.userId,
      name: parsed.name,
      role: parsed.role as SessionRole,
    };
  } catch {
    return null;
  }
}

export function parseCookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) {
    return null;
  }

  const segments = cookieHeader.split(';');
  for (const segment of segments) {
    const eqIndex = segment.indexOf('=');
    if (eqIndex === -1) continue;
    const key = segment.slice(0, eqIndex).trim();
    if (key === name) {
      const rawValue = segment.slice(eqIndex + 1).trim();
      try {
        return decodeURIComponent(rawValue);
      } catch {
        return rawValue;
      }
    }
  }
  return null;
}

export function resolveSessionFromCookieValue(
  token: string | null | undefined,
  nowMs = Date.now(),
): ConsoleSession | null {
  if (token) {
    const verified = verifySessionToken(token, nowMs);
    if (!verified) {
      return null;
    }
    return {
      ...verified,
      isDemoFallback: false,
    };
  }

  if (process.env.REQUIRE_AUTH === 'true') {
    return null;
  }

  return createSharedDemoSession('admin', true);
}

export type SessionResolution =
  | { ok: true; session: ConsoleSession }
  | { ok: false; response: NextResponse<{ code: string; message: string }> };

/** Resolves signed cookie session or falls back to demo admin unless expired/tampered or REQUIRE_AUTH=true. */
export function resolveSession(request: Request, nowMs = Date.now()): SessionResolution {
  const token = parseCookieValue(request.headers.get('cookie'), SESSION_COOKIE_NAME);

  if (token !== null) {
    const verified = verifySessionToken(token, nowMs);
    if (!verified) {
      return {
        ok: false,
        response: NextResponse.json(
          { code: 'UNAUTHORIZED', message: '유효하지 않거나 만료된 세션입니다. 다시 로그인해 주세요.' },
          { status: 401 },
        ),
      };
    }
    return {
      ok: true,
      session: {
        ...verified,
        isDemoFallback: false,
      },
    };
  }

  if (process.env.REQUIRE_AUTH === 'true') {
    return {
      ok: false,
      response: NextResponse.json(
        { code: 'UNAUTHORIZED', message: '로그인이 필요합니다.' },
        { status: 401 },
      ),
    };
  }

  return {
    ok: true,
    session: createSharedDemoSession('admin', true),
  };
}

/** Enforces session authentication and RBAC role checks on mutating API routes. */
export function requireRole(
  request: Request,
  allowedRoles: ReadonlyArray<SessionRole>,
): SessionResolution {
  const resolved = resolveSession(request);
  if (!resolved.ok) {
    return resolved;
  }

  if (!allowedRoles.includes(resolved.session.role)) {
    return {
      ok: false,
      response: NextResponse.json(
        { code: 'FORBIDDEN', message: '이 작업을 수행할 권한이 없습니다.' },
        { status: 403 },
      ),
    };
  }

  return resolved;
}

function isSecureRequest(request: Request): boolean {
  const forwardedProto = request.headers.get('x-forwarded-proto');
  if (forwardedProto) {
    return forwardedProto.split(',')[0]?.trim().toLowerCase() === 'https';
  }
  try {
    return new URL(request.url).protocol === 'https:';
  } catch {
    return false;
  }
}

export function buildSessionSetCookieHeader(request: Request, token: string): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (process.env.NODE_ENV === 'production' && isSecureRequest(request)) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export function buildClearSessionCookieHeader(request: Request): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (process.env.NODE_ENV === 'production' && isSecureRequest(request)) {
    parts.push('Secure');
  }
  return parts.join('; ');
}
