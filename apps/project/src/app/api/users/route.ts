import { NextResponse } from 'next/server';
import { requireRole } from '@/app/api/_lib/auth';
import { userRepository } from '@/app/api/_lib/repositories';
import { parseValidatedBody } from '@/app/api/_lib/request';
import { createUserSchema } from '@/app/api/_lib/schemas';

export async function GET() {
  return NextResponse.json(await userRepository.list());
}

export async function POST(request: Request) {
  const auth = requireRole(request, ['admin', 'manager']);
  if (!auth.ok) {
    return auth.response;
  }

  const parsed = await parseValidatedBody(request, createUserSchema, (issue) => {
    const field = issue.path[0];
    if (field === 'name') {
      return { code: 'INVALID_NAME', message: issue.message };
    }
    if (field === 'email') {
      return { code: 'INVALID_EMAIL', message: issue.message };
    }
    return { code: 'INVALID_ROLE', message: issue.message };
  });
  if (!parsed.ok) {
    return parsed.response;
  }

  const { name, email, role } = parsed.data;
  if (await userRepository.findByEmail(email)) {
    return NextResponse.json(
      { code: 'DUPLICATE_EMAIL', message: '이미 등록된 이메일 주소입니다.' },
      { status: 409 },
    );
  }

  const created = await userRepository.create({ name, email, role });
  return NextResponse.json(created, { status: 201 });
}
