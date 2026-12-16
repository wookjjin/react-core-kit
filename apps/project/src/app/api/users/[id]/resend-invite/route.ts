import { NextResponse } from 'next/server';
import { requireRole } from '@/app/api/_lib/auth';
import { withApiObservability } from '@/app/api/_lib/observability';
import { auditLogRepository, userRepository } from '@/app/api/_lib/repositories';

export const POST = withApiObservability<{ params: Promise<{ id: string }> }>(
  { route: '/api/users/[id]/resend-invite', mutating: true },
  async (request, context, { requestId }) => {
    const auth = requireRole(request, ['admin', 'manager']);
    if (!auth.ok) {
      return auth.response;
    }

    const { id } = await context.params;
    const user = await userRepository.findById(id);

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

    await auditLogRepository.append({
      actor: auth.session.name,
      actorRole: auth.session.role,
      resource: 'users',
      action: '초대 메일 재전송',
      target: user.email,
      tone: 'info',
      requestId,
    });

    return NextResponse.json({
      id: user.id,
      email: user.email,
      resentAt: new Date().toISOString(),
    });
  },
);
