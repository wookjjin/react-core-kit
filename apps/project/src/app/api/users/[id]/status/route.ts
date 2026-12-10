import { NextResponse } from 'next/server';
import { parseJsonBody } from '@/app/api/_lib/request';
import { updateMockUserStatus, type MockUserRecord } from '@/app/api/_mock/usersStore';

const ALLOWED_STATUSES = new Set<MockUserRecord['status']>(['active', 'invited', 'suspended']);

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

  if (
    typeof payload.status !== 'string' ||
    !ALLOWED_STATUSES.has(payload.status as MockUserRecord['status'])
  ) {
    return NextResponse.json(
      { code: 'INVALID_STATUS', message: '올바른 사용자 상태가 아닙니다.' },
      { status: 400 },
    );
  }

  const updated = updateMockUserStatus(id, payload.status as MockUserRecord['status']);
  if (!updated) {
    return NextResponse.json(
      { code: 'USER_NOT_FOUND', message: '사용자를 찾을 수 없습니다.' },
      { status: 404 },
    );
  }

  return NextResponse.json(updated);
}
