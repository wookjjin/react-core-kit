import { NextResponse } from 'next/server';
import { requireRole } from '@/app/api/_lib/auth';
import { withApiObservability } from '@/app/api/_lib/observability';
import { auditLogRepository, userRepository } from '@/app/api/_lib/repositories';
import { parseValidatedBody } from '@/app/api/_lib/request';
import { updateUserRoleSchema } from '@/app/api/_lib/schemas';

export const PATCH = withApiObservability<{ params: Promise<{ id: string }> }>(
  { route: '/api/users/[id]/role', mutating: true },
  async (request, context, { requestId }) => {
    const auth = requireRole(request, ['admin', 'manager']);
    if (!auth.ok) {
      return auth.response;
    }

    const { id } = await context.params;
    const parsed = await parseValidatedBody(request, updateUserRoleSchema, (issue) => ({
      code: 'INVALID_ROLE',
      message: issue.message,
    }));
    if (!parsed.ok) {
      return parsed.response;
    }

    const updated = await userRepository.updateRole(id, parsed.data.role);
    if (!updated) {
      return NextResponse.json(
        { code: 'USER_NOT_FOUND', message: '사용자를 찾을 수 없습니다.' },
        { status: 404 },
      );
    }

    await auditLogRepository.append({
      actor: auth.session.name,
      actorRole: auth.session.role,
      resource: 'users',
      action: `역할 변경 → ${updated.role}`,
      target: updated.id,
      tone: 'primary',
      requestId,
    });

    return NextResponse.json(updated);
  },
);
