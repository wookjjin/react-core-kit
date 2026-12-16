import { NextResponse } from 'next/server';
import {
  buildClearSessionCookieHeader,
  buildSessionSetCookieHeader,
  createDemoSessionForRole,
  resolveSession,
  signSessionToken,
} from '@/app/api/_lib/auth';
import { withApiObservability } from '@/app/api/_lib/observability';
import { parseValidatedBody } from '@/app/api/_lib/request';
import { switchSessionRoleSchema } from '@/app/api/_lib/schemas';

export const dynamic = 'force-dynamic';

export const GET = withApiObservability({ route: '/api/auth/session' }, async (request) => {
  const resolved = resolveSession(request);
  if (!resolved.ok) {
    return resolved.response;
  }

  return NextResponse.json(
    {
      authenticated: true,
      user: resolved.session,
    },
    {
      headers: { 'Cache-Control': 'no-store' },
    },
  );
});

export const POST = withApiObservability(
  {
    route: '/api/auth/session',
    mutating: true,
    rateLimitBucket: 'auth',
    rateLimitLimit: 30,
  },
  async (request) => {
    const parsed = await parseValidatedBody(request, switchSessionRoleSchema, () => ({
      code: 'INVALID_ROLE',
      message: '올바른 역할을 선택해 주세요.',
    }));
    if (!parsed.ok) {
      return parsed.response;
    }

    const persona = createDemoSessionForRole(parsed.data.role);
    const token = signSessionToken(persona);

    return NextResponse.json(
      {
        authenticated: true,
        user: {
          ...persona,
          isDemoFallback: false,
        },
      },
      {
        headers: {
          'Cache-Control': 'no-store',
          'Set-Cookie': buildSessionSetCookieHeader(request, token),
        },
      },
    );
  },
);

export const DELETE = withApiObservability(
  {
    route: '/api/auth/session',
    mutating: true,
    rateLimitBucket: 'auth',
    rateLimitLimit: 30,
  },
  async (request) =>
    NextResponse.json(
      { cleared: true },
      {
        headers: {
          'Cache-Control': 'no-store',
          'Set-Cookie': buildClearSessionCookieHeader(request),
        },
      },
    ),
);
