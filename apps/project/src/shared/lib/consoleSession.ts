export type SessionRole = 'admin' | 'manager' | 'member';

export interface ConsoleSession {
  userId: string;
  name: string;
  role: SessionRole;
  isDemoFallback: boolean;
}

export interface SessionRoleMeta {
  label: string;
  shortLabel: string;
  description: string;
  demoName: string;
  demoUserId: string;
}

export const SESSION_COOKIE_NAME = 'core-console-session';

export const SESSION_ROLES: ReadonlyArray<SessionRole> = ['admin', 'manager', 'member'];

export const SESSION_ROLE_META: Record<SessionRole, SessionRoleMeta> = {
  admin: {
    label: '관리자',
    shortLabel: '관리자',
    description: '멤버·청구·워크스페이스 설정 전체 제어',
    demoName: '김서연',
    demoUserId: 'usr_1',
  },
  manager: {
    label: '매니저',
    shortLabel: '매니저',
    description: '멤버 초대·역할 변경 허용 (청구·설정 읽기 전용)',
    demoName: '이도현',
    demoUserId: 'usr_2',
  },
  member: {
    label: '일반 멤버',
    shortLabel: '멤버',
    description: '모든 콘솔 화면 읽기 전용 (변경 요청 403)',
    demoName: '박지우',
    demoUserId: 'usr_3',
  },
};

export function createDemoSessionForRole(
  role: SessionRole,
  isDemoFallback = false,
): ConsoleSession {
  const meta = SESSION_ROLE_META[role];
  return {
    userId: meta.demoUserId,
    name: meta.demoName,
    role,
    isDemoFallback,
  };
}

export function canManageUsers(role: SessionRole): boolean {
  return role === 'admin' || role === 'manager';
}

export function canManageBilling(role: SessionRole): boolean {
  return role === 'admin';
}

export function canManageSettings(role: SessionRole): boolean {
  return role === 'admin';
}
