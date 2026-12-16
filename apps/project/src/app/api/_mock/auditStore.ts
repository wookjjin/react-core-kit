export type AuditTone = 'info' | 'primary' | 'success' | 'warning' | 'danger';
export type AuditResource = 'users' | 'billing' | 'settings' | 'system';

export interface AuditLogRecord {
  id: number;
  event: 'audit' | 'complete';
  actor: string;
  actorRole: 'admin' | 'manager' | 'member' | 'system';
  resource: AuditResource;
  action: string;
  target: string;
  tone: AuditTone;
  requestId: string | null;
  timestamp: string;
}

export interface CreateAuditLogInput {
  event?: 'audit' | 'complete';
  actor: string;
  actorRole?: 'admin' | 'manager' | 'member' | 'system';
  resource: AuditResource;
  action: string;
  target: string;
  tone?: AuditTone;
  requestId?: string | null;
  timestamp?: string;
}

export interface ListAuditLogsOptions {
  afterId?: number;
  limit?: number;
  resource?: AuditResource;
  order?: 'asc' | 'desc';
}

export const INITIAL_AUDIT_LOGS: ReadonlyArray<AuditLogRecord> = [
  {
    id: 1,
    event: 'audit',
    actor: '김서연',
    actorRole: 'admin',
    resource: 'system',
    action: '역할 정책 검증 시작',
    target: 'RBAC v2',
    tone: 'info',
    requestId: null,
    timestamp: '2026-12-14T15:00:01.000Z',
  },
  {
    id: 2,
    event: 'audit',
    actor: '박지우',
    actorRole: 'manager',
    resource: 'users',
    action: '역할 변경: 일반 멤버 → 매니저',
    target: 'usr_3',
    tone: 'primary',
    requestId: null,
    timestamp: '2026-12-14T15:00:02.000Z',
  },
  {
    id: 3,
    event: 'audit',
    actor: '이도현',
    actorRole: 'admin',
    resource: 'billing',
    action: '청구서 발행 알림 전송',
    target: 'Enterprise · 월간',
    tone: 'info',
    requestId: null,
    timestamp: '2026-12-14T15:00:03.000Z',
  },
  {
    id: 4,
    event: 'audit',
    actor: '시스템',
    actorRole: 'system',
    resource: 'system',
    action: '보안 감사 스냅샷 동기화 완료',
    target: '3/3 워크스페이스',
    tone: 'success',
    requestId: null,
    timestamp: '2026-12-14T15:00:04.000Z',
  },
  {
    id: 5,
    event: 'complete',
    actor: 'Core Console',
    actorRole: 'system',
    resource: 'system',
    action: '실시간 감사 스트림 배치 완료',
    target: '총 5건 수신',
    tone: 'success',
    requestId: null,
    timestamp: '2026-12-14T15:00:05.000Z',
  },
];

const STORE_KEY = '__coreConsoleMockAuditStore' as const;

interface MockAuditStoreState {
  logs: AuditLogRecord[];
  nextId: number;
}

const globalStoreHost = globalThis as typeof globalThis & {
  [STORE_KEY]?: MockAuditStoreState;
};

function getStore(): MockAuditStoreState {
  if (!globalStoreHost[STORE_KEY]) {
    globalStoreHost[STORE_KEY] = {
      logs: INITIAL_AUDIT_LOGS.map((item) => ({ ...item })),
      nextId: INITIAL_AUDIT_LOGS.length + 1,
    };
  }
  return globalStoreHost[STORE_KEY];
}

export function listMockAuditLogs(options: ListAuditLogsOptions = {}): AuditLogRecord[] {
  const { afterId, limit, resource, order = 'asc' } = options;
  let items = getStore().logs.filter((item) => {
    if (afterId !== undefined && item.id <= afterId) {
      return false;
    }
    if (resource !== undefined && item.resource !== resource) {
      return false;
    }
    return true;
  });

  if (order === 'desc') {
    items = [...items].sort((a, b) => b.id - a.id);
  } else {
    items = [...items].sort((a, b) => a.id - b.id);
  }

  if (limit !== undefined && limit > 0) {
    items = items.slice(0, limit);
  }

  return items.map((item) => ({ ...item }));
}

export function appendMockAuditLog(input: CreateAuditLogInput): AuditLogRecord {
  const store = getStore();
  const record: AuditLogRecord = {
    id: store.nextId++,
    event: input.event ?? 'audit',
    actor: input.actor,
    actorRole: input.actorRole ?? 'system',
    resource: input.resource,
    action: input.action,
    target: input.target,
    tone: input.tone ?? 'info',
    requestId: input.requestId ?? null,
    timestamp: input.timestamp ?? new Date().toISOString(),
  };
  store.logs.push(record);
  return { ...record };
}

export function resetMockAuditStoreForTests(): void {
  globalStoreHost[STORE_KEY] = {
    logs: INITIAL_AUDIT_LOGS.map((item) => ({ ...item })),
    nextId: INITIAL_AUDIT_LOGS.length + 1,
  };
}
