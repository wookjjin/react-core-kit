import { NextResponse } from 'next/server';
import { findMockUserById } from '@/app/api/_mock/usersStore';

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const user = findMockUserById(id);

  if (!user) {
    return NextResponse.json(
      { code: 'USER_NOT_FOUND', message: '사용자를 찾을 수 없습니다.' },
      { status: 404 },
    );
  }

  if (user.status !== 'invited') {
    return NextResponse.json(
      { code: 'NOT_INVITED', message: '초대 대기 중인 멤버에게만 메일을 재전송할 수 있습니다.' },
      { status: 400 },
    );
  }

  return NextResponse.json({
    id: user.id,
    email: user.email,
    resentAt: new Date().toISOString(),
  });
}
