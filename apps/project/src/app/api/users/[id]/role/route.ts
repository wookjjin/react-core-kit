import { NextResponse } from 'next/server';
import { updateMockUserRole, type MockUserRecord } from '@/app/api/_mock/usersStore';

const ALLOWED_ROLES = new Set<MockUserRecord['role']>(['admin', 'manager', 'member']);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const payload = (await request.json()) as { role?: unknown };

  if (typeof payload.role !== 'string' || !ALLOWED_ROLES.has(payload.role as MockUserRecord['role'])) {
    return NextResponse.json({ message: 'Invalid role' }, { status: 400 });
  }

  const updated = updateMockUserRole(id, payload.role as MockUserRecord['role']);
  if (!updated) {
    return NextResponse.json({ message: 'User not found' }, { status: 404 });
  }

  return NextResponse.json(updated);
}
