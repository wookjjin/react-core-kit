import { NextResponse } from 'next/server';
import { requireRole } from '@/app/api/_lib/auth';
import { withApiObservability } from '@/app/api/_lib/observability';
import { auditLogRepository, userRepository } from '@/app/api/_lib/repositories';
import { parseValidatedBody } from '@/app/api/_lib/request';
import { updateUserStatusSchema } from '@/app/api/_lib/schemas';

export const PATCH = withApiObservability<{ params: Promise<{ id: string }> }>(
  { route: '/api/users/[id]/status', mutating: true },
  async (request, context, { requestId }) => {
    const auth = requireRole(request, ['admin', 'manager']);
    if (!auth.ok) {
      return auth.response;
    }

    const { id } = await context.params;
    const parsed = await parseValidatedBody(request, updateUserStatusSchema, (issue) => ({
      code: 'INVALID_STATUS',
      message: issue.message,
    }));
    if (!parsed.ok) {
      return parsed.response;
    }

    const updated = await userRepository.updateStatus(id, parsed.data.status);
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
      action: `상태 변경 → ${updated.status}`,
      target: updated.id,
      tone: updated.status === 'suspended' ? 'warning' : 'success',
      requestId,
    });

    return NextResponse.json(updated);
  },
);
