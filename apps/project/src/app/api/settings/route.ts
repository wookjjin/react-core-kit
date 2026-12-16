import { NextResponse } from 'next/server';
import { requireRole } from '@/app/api/_lib/auth';
import { withApiObservability } from '@/app/api/_lib/observability';
import { auditLogRepository, settingsRepository } from '@/app/api/_lib/repositories';
import { parseValidatedBody } from '@/app/api/_lib/request';
import { updateWorkspaceSettingsSchema } from '@/app/api/_lib/schemas';

export const GET = withApiObservability({ route: '/api/settings' }, async () =>
  NextResponse.json(await settingsRepository.get()),
);

export const PATCH = withApiObservability(
  { route: '/api/settings', mutating: true },
  async (request, _context, { requestId }) => {
    const auth = requireRole(request, ['admin']);
    if (!auth.ok) {
      return auth.response;
    }

    const parsed = await parseValidatedBody(request, updateWorkspaceSettingsSchema, (issue) => {
      const field = issue.path[0];
      if (field === 'seatLimit') {
        return { code: 'INVALID_SEAT_LIMIT', message: issue.message };
      }
      if (field === 'alertThresholdPct') {
        return { code: 'INVALID_THRESHOLD', message: issue.message };
      }
      return { code: 'INVALID_TEAMS', message: '기본 배정 팀을 최소 1개 이상 선택해 주세요.' };
    });
    if (!parsed.ok) {
      return parsed.response;
    }

    const updated = await settingsRepository.update({
      seatLimit: parsed.data.seatLimit,
      alertThresholdPct: parsed.data.alertThresholdPct,
      defaultTeams: parsed.data.defaultTeams,
    });

    await auditLogRepository.append({
      actor: auth.session.name,
      actorRole: auth.session.role,
      resource: 'settings',
      action: `워크스페이스 정책 변경 (좌석 ${updated.seatLimit}, 임계치 ${updated.alertThresholdPct}%)`,
      target: updated.workspaceName,
      tone: 'info',
      requestId,
    });

    return NextResponse.json(updated);
  },
);
