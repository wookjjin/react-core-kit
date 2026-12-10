import { NextResponse } from 'next/server';
import { parseJsonBody } from '@/app/api/_lib/request';
import { updateMockUserRole, type MockUserRecord } from '@/app/api/_mock/usersStore';

const ALLOWED_ROLES = new Set<MockUserRecord['role']>(['admin', 'manager', 'member']);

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

  if (typeof payload.role !== 'string' || !ALLOWED_ROLES.has(payload.role as MockUserRecord['role'])) {
    return NextResponse.json(
      { code: 'INVALID_ROLE', message: '올바른 역할을 선택해 주세요.' },
      { status: 400 },
    );
  }

  const updated = updateMockUserRole(id, payload.role as MockUserRecord['role']);
  if (!updated) {
    return NextResponse.json(
      { code: 'USER_NOT_FOUND', message: '사용자를 찾을 수 없습니다.' },
      { status: 404 },
    );
  }

  return NextResponse.json(updated);
}
