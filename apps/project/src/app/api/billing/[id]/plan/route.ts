import { NextResponse } from 'next/server';
import { parseJsonBody } from '@/app/api/_lib/request';
import { updateMockBillingPlan, type MockBillingPlan } from '@/app/api/_mock/billingStore';

const ALLOWED_PLANS = new Set<MockBillingPlan>(['Starter', 'Pro', 'Enterprise']);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const parsed = await parseJsonBody(request);
  if (!parsed.ok) {
    return parsed.response;
  }

  const payload = parsed.data;

  if (typeof payload.plan !== 'string' || !ALLOWED_PLANS.has(payload.plan as MockBillingPlan)) {
    return NextResponse.json(
      { code: 'INVALID_PLAN', message: '올바른 요금제를 선택해 주세요.' },
      { status: 400 },
    );
  }

  const updated = updateMockBillingPlan(id, payload.plan as MockBillingPlan);
  if (!updated) {
    return NextResponse.json(
      { code: 'ACCOUNT_NOT_FOUND', message: '청구 계정을 찾을 수 없습니다.' },
      { status: 404 },
    );
  }

  return NextResponse.json(updated);
}
