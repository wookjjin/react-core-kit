import { NextResponse } from 'next/server';
import {
  buildClearSessionCookieHeader,
  buildSessionSetCookieHeader,
  createDemoSessionForRole,
  resolveSession,
  signSessionToken,
} from '@/app/api/_lib/auth';
import { parseValidatedBody } from '@/app/api/_lib/request';
import { switchSessionRoleSchema } from '@/app/api/_lib/schemas';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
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
}

export async function POST(request: Request) {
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
}

export async function DELETE(request: Request) {
  return NextResponse.json(
    { cleared: true },
    {
      headers: {
        'Cache-Control': 'no-store',
        'Set-Cookie': buildClearSessionCookieHeader(request),
      },
    },
  );
}
