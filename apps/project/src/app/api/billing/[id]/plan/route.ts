import { NextResponse } from 'next/server';
import { requireRole } from '@/app/api/_lib/auth';
import { withApiObservability } from '@/app/api/_lib/observability';
import { auditLogRepository, billingRepository } from '@/app/api/_lib/repositories';
import { parseValidatedBody } from '@/app/api/_lib/request';
import { updateBillingPlanSchema } from '@/app/api/_lib/schemas';

export const PATCH = withApiObservability<{ params: Promise<{ id: string }> }>(
  { route: '/api/billing/[id]/plan', mutating: true },
  async (request, context, { requestId }) => {
    const auth = requireRole(request, ['admin']);
    if (!auth.ok) {
      return auth.response;
    }

    const { id } = await context.params;
    const parsed = await parseValidatedBody(request, updateBillingPlanSchema, (issue) => ({
      code: 'INVALID_PLAN',
      message: issue.message,
    }));
    if (!parsed.ok) {
      return parsed.response;
    }

    const updated = await billingRepository.updatePlan(id, parsed.data.plan);
    if (!updated) {
      return NextResponse.json(
        { code: 'ACCOUNT_NOT_FOUND', message: '청구 계정을 찾을 수 없습니다.' },
        { status: 404 },
      );
    }

    await auditLogRepository.append({
      actor: auth.session.name,
      actorRole: auth.session.role,
      resource: 'billing',
      action: `플랜 변경 → ${updated.plan}`,
      target: updated.accountId,
      tone: 'primary',
      requestId,
    });

    return NextResponse.json(updated);
  },
);
