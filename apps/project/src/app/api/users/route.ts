import { NextResponse } from 'next/server';
import {
  isValidEmail,
  MAX_USER_NAME_LENGTH,
  parseJsonBody,
} from '@/app/api/_lib/request';
import {
  createMockUser,
  findMockUserByEmail,
  listMockUsers,
  type MockUserRecord,
} from '@/app/api/_mock/usersStore';

const ALLOWED_ROLES = new Set<MockUserRecord['role']>(['admin', 'manager', 'member']);

export async function GET() {
  return NextResponse.json(listMockUsers());
}

export async function POST(request: Request) {
  const parsed = await parseJsonBody(request);
  if (!parsed.ok) {
    return parsed.response;
  }

  const payload = parsed.data;
  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const role = payload.role;

  if (!name) {
    return NextResponse.json({ code: 'INVALID_NAME', message: '이름을 입력해 주세요.' }, { status: 400 });
  }
  if (name.length > MAX_USER_NAME_LENGTH) {
    return NextResponse.json(
      { code: 'INVALID_NAME', message: `이름은 ${MAX_USER_NAME_LENGTH}자 이하로 입력해 주세요.` },
      { status: 400 },
    );
  }
  if (!isValidEmail(email)) {
    return NextResponse.json(
      { code: 'INVALID_EMAIL', message: '올바른 이메일 주소를 입력해 주세요.' },
      { status: 400 },
    );
  }
  if (typeof role !== 'string' || !ALLOWED_ROLES.has(role as MockUserRecord['role'])) {
    return NextResponse.json(
      { code: 'INVALID_ROLE', message: '올바른 역할을 선택해 주세요.' },
      { status: 400 },
    );
  }
  if (findMockUserByEmail(email)) {
    return NextResponse.json(
      { code: 'DUPLICATE_EMAIL', message: '이미 등록된 이메일 주소입니다.' },
      { status: 409 },
    );
  }

  const created = createMockUser({
    name,
    email,
    role: role as MockUserRecord['role'],
  });
  return NextResponse.json(created, { status: 201 });
}
