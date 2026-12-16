import { NextResponse } from 'next/server';
import { requireRole } from '@/app/api/_lib/auth';
import { withApiObservability } from '@/app/api/_lib/observability';
import { auditLogRepository, userRepository } from '@/app/api/_lib/repositories';
import { parseValidatedBody } from '@/app/api/_lib/request';
import { createUserSchema } from '@/app/api/_lib/schemas';

export const GET = withApiObservability({ route: '/api/users' }, async () =>
  NextResponse.json(await userRepository.list()),
);

export const POST = withApiObservability(
  { route: '/api/users', mutating: true },
  async (request, _context, { requestId }) => {
    const auth = requireRole(request, ['admin', 'manager']);
    if (!auth.ok) {
      return auth.response;
    }

    const parsed = await parseValidatedBody(request, createUserSchema, (issue) => {
      const field = issue.path[0];
      if (field === 'name') {
        return { code: 'INVALID_NAME', message: issue.message };
      }
      if (field === 'email') {
        return { code: 'INVALID_EMAIL', message: issue.message };
      }
      return { code: 'INVALID_ROLE', message: issue.message };
    });
    if (!parsed.ok) {
      return parsed.response;
    }

    const { name, email, role } = parsed.data;
    if (await userRepository.findByEmail(email)) {
      return NextResponse.json(
        { code: 'DUPLICATE_EMAIL', message: '이미 등록된 이메일 주소입니다.' },
        { status: 409 },
      );
    }

    const created = await userRepository.create({ name, email, role });
    await auditLogRepository.append({
      actor: auth.session.name,
      actorRole: auth.session.role,
      resource: 'users',
      action: `신규 멤버 초대 (${created.role})`,
      target: created.email,
      tone: 'success',
      requestId,
    });
    return NextResponse.json(created, { status: 201 });
  },
);
