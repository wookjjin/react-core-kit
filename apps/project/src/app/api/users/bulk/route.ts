import { NextResponse } from 'next/server';
import { requireRole } from '@/app/api/_lib/auth';
import { withApiObservability } from '@/app/api/_lib/observability';
import { auditLogRepository, userRepository } from '@/app/api/_lib/repositories';
import { parseValidatedBody } from '@/app/api/_lib/request';
import { bulkUpdateUsersSchema } from '@/app/api/_lib/schemas';

/** Bulk-updates member roles or statuses with Zod validation and session RBAC enforcement. */
export const POST = withApiObservability(
  { route: '/api/users/bulk', mutating: true },
  async (request, _context, { requestId }) => {
    const auth = requireRole(request, ['admin', 'manager']);
    if (!auth.ok) {
      return auth.response;
    }

    const parsed = await parseValidatedBody(request, bulkUpdateUsersSchema, (issue) => {
      const field = issue.path[0];
      if (field === 'ids') {
        return { code: 'INVALID_IDS', message: issue.message };
      }
      if (field === 'role') {
        return { code: 'INVALID_ROLE', message: issue.message };
      }
      if (field === 'status') {
        return { code: 'INVALID_STATUS', message: issue.message };
      }
      return { code: 'INVALID_BULK_ACTION', message: '허용된 일괄 작업 유형이 아닙니다.' };
    });
    if (!parsed.ok) {
      return parsed.response;
    }

    const payload = parsed.data;
    const result = await userRepository.bulkUpdate(
      payload.action === 'role'
        ? { ids: payload.ids, role: payload.role }
        : { ids: payload.ids, status: payload.status },
    );

    if (result.updated.length === 0) {
      return NextResponse.json(
        { code: 'USER_NOT_FOUND', message: '일괄 변경할 사용자를 찾을 수 없습니다.' },
        { status: 404 },
      );
    }

    await auditLogRepository.append({
      actor: auth.session.name,
      actorRole: auth.session.role,
      resource: 'users',
      action: `일괄 변경 (${payload.action}: ${payload.action === 'role' ? payload.role : payload.status})`,
      target: `${result.updated.length}명`,
      tone: 'primary',
      requestId,
    });

    return NextResponse.json(result);
  },
);
