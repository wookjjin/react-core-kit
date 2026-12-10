import { NextResponse } from 'next/server';
import { parseJsonBody } from '@/app/api/_lib/request';
import {
  ALLOWED_WORKSPACE_TEAMS,
  getMockWorkspaceSettings,
  updateMockWorkspaceSettings,
  type MockWorkspaceTeamId,
} from '@/app/api/_mock/settingsStore';

export async function GET() {
  return NextResponse.json(getMockWorkspaceSettings());
}

export async function PATCH(request: Request) {
  const parsed = await parseJsonBody(request);
  if (!parsed.ok) {
    return parsed.response;
  }

  const payload = parsed.data;

  const seatLimit = payload.seatLimit;
  const alertThresholdPct = payload.alertThresholdPct;
  const defaultTeams = payload.defaultTeams;

  if (
    typeof seatLimit !== 'number' ||
    !Number.isFinite(seatLimit) ||
    seatLimit < 10 ||
    seatLimit > 100
  ) {
    return NextResponse.json(
      { code: 'INVALID_SEAT_LIMIT', message: '최대 좌석 수는 10석~100석 사이여야 합니다.' },
      { status: 400 },
    );
  }

  if (
    typeof alertThresholdPct !== 'number' ||
    !Number.isFinite(alertThresholdPct) ||
    alertThresholdPct < 50 ||
    alertThresholdPct > 95
  ) {
    return NextResponse.json(
      { code: 'INVALID_THRESHOLD', message: '알림 임계값은 50%~95% 사이여야 합니다.' },
      { status: 400 },
    );
  }

  if (
    !Array.isArray(defaultTeams) ||
    defaultTeams.length === 0 ||
    !defaultTeams.every(
      (team) =>
        typeof team === 'string' && ALLOWED_WORKSPACE_TEAMS.has(team as MockWorkspaceTeamId),
    )
  ) {
    return NextResponse.json(
      { code: 'INVALID_TEAMS', message: '기본 배정 팀을 최소 1개 이상 선택해 주세요.' },
      { status: 400 },
    );
  }

  const uniqueTeams = Array.from(new Set(defaultTeams as MockWorkspaceTeamId[]));
  const updated = updateMockWorkspaceSettings({
    seatLimit,
    alertThresholdPct,
    defaultTeams: uniqueTeams,
  });

  return NextResponse.json(updated);
}
