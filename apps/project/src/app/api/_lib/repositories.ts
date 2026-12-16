import { publishAuditEvent } from '@/app/api/_db/auditBus';
import { resolveStorageBackend } from '@/app/api/_db/client';
import {
  pgAuditLogRepository,
  pgBillingRepository,
  pgSettingsRepository,
  pgUserRepository,
} from '@/app/api/_db/repositories.pg';
import {
  sqliteAuditLogRepository,
  sqliteBillingRepository,
  sqliteSettingsRepository,
  sqliteUserRepository,
} from '@/app/api/_db/repositories.sqlite';
import {
  appendMockAuditLog,
  listMockAuditLogs,
  type AuditLogRecord,
  type CreateAuditLogInput,
  type ListAuditLogsOptions,
} from '@/app/api/_mock/auditStore';
import {
  listMockBillingAccounts,
  updateMockBillingPlan,
  type MockBillingAccountRecord,
  type MockBillingPlan,
} from '@/app/api/_mock/billingStore';
import {
  getMockWorkspaceSettings,
  recordMockBulkImport,
  updateMockWorkspaceSettings,
  type MockWorkspaceSettingsRecord,
  type MockWorkspaceTeamId,
} from '@/app/api/_mock/settingsStore';
import {
  bulkUpdateMockUsers,
  createMockUser,
  findMockUserByEmail,
  findMockUserById,
  listMockUsers,
  updateMockUserRole,
  updateMockUserStatus,
  type MockUserRecord,
} from '@/app/api/_mock/usersStore';

export interface UserRepository {
  list: () => Promise<MockUserRecord[]>;
  findById: (id: string) => Promise<MockUserRecord | null>;
  findByEmail: (email: string) => Promise<MockUserRecord | null>;
  create: (params: {
    name: string;
    email: string;
    role: MockUserRecord['role'];
  }) => Promise<MockUserRecord>;
  updateRole: (id: string, role: MockUserRecord['role']) => Promise<MockUserRecord | null>;
  updateStatus: (id: string, status: MockUserRecord['status']) => Promise<MockUserRecord | null>;
  bulkUpdate: (params: {
    ids: ReadonlyArray<string>;
    role?: MockUserRecord['role'];
    status?: MockUserRecord['status'];
  }) => Promise<{ updated: MockUserRecord[]; notFoundIds: string[] }>;
}

export interface BillingRepository {
  list: () => Promise<MockBillingAccountRecord[]>;
  updatePlan: (
    accountId: string,
    plan: MockBillingPlan,
  ) => Promise<MockBillingAccountRecord | null>;
}

export interface SettingsRepository {
  get: () => Promise<MockWorkspaceSettingsRecord>;
  update: (patch: {
    seatLimit: number;
    alertThresholdPct: number;
    defaultTeams: MockWorkspaceTeamId[];
  }) => Promise<MockWorkspaceSettingsRecord>;
  recordBulkImport: (params: {
    fileName: string;
    importedCount: number;
  }) => Promise<MockWorkspaceSettingsRecord>;
}

export interface AuditLogRepository {
  list: (options?: ListAuditLogsOptions) => Promise<AuditLogRecord[]>;
  append: (input: CreateAuditLogInput) => Promise<AuditLogRecord>;
}

const memoryUserRepository: UserRepository = {
  list: async () => listMockUsers(),
  findById: async (id) => findMockUserById(id),
  findByEmail: async (email) => findMockUserByEmail(email),
  create: async (params) => createMockUser(params),
  updateRole: async (id, role) => updateMockUserRole(id, role),
  updateStatus: async (id, status) => updateMockUserStatus(id, status),
  bulkUpdate: async (params) => bulkUpdateMockUsers(params),
};

const memoryBillingRepository: BillingRepository = {
  list: async () => listMockBillingAccounts(),
  updatePlan: async (accountId, plan) => updateMockBillingPlan(accountId, plan),
};

const memorySettingsRepository: SettingsRepository = {
  get: async () => getMockWorkspaceSettings(),
  update: async (patch) => updateMockWorkspaceSettings(patch),
  recordBulkImport: async (params) => recordMockBulkImport(params),
};

const memoryAuditLogRepository: AuditLogRepository = {
  list: async (options) => listMockAuditLogs(options),
  append: async (input) => {
    const record = appendMockAuditLog(input);
    publishAuditEvent(record);
    return record;
  },
};

function selectUserRepo(): UserRepository {
  const backend = resolveStorageBackend();
  if (backend === 'sqlite') return sqliteUserRepository;
  if (backend === 'postgres') return pgUserRepository;
  return memoryUserRepository;
}

function selectBillingRepo(): BillingRepository {
  const backend = resolveStorageBackend();
  if (backend === 'sqlite') return sqliteBillingRepository;
  if (backend === 'postgres') return pgBillingRepository;
  return memoryBillingRepository;
}

function selectSettingsRepo(): SettingsRepository {
  const backend = resolveStorageBackend();
  if (backend === 'sqlite') return sqliteSettingsRepository;
  if (backend === 'postgres') return pgSettingsRepository;
  return memorySettingsRepository;
}

function selectAuditLogRepo(): AuditLogRepository {
  const backend = resolveStorageBackend();
  if (backend === 'sqlite') return sqliteAuditLogRepository;
  if (backend === 'postgres') return pgAuditLogRepository;
  return memoryAuditLogRepository;
}

export const userRepository: UserRepository = {
  list: () => selectUserRepo().list(),
  findById: (id) => selectUserRepo().findById(id),
  findByEmail: (email) => selectUserRepo().findByEmail(email),
  create: (params) => selectUserRepo().create(params),
  updateRole: (id, role) => selectUserRepo().updateRole(id, role),
  updateStatus: (id, status) => selectUserRepo().updateStatus(id, status),
  bulkUpdate: (params) => selectUserRepo().bulkUpdate(params),
};

export const billingRepository: BillingRepository = {
  list: () => selectBillingRepo().list(),
  updatePlan: (accountId, plan) => selectBillingRepo().updatePlan(accountId, plan),
};

export const settingsRepository: SettingsRepository = {
  get: () => selectSettingsRepo().get(),
  update: (patch) => selectSettingsRepo().update(patch),
  recordBulkImport: (params) => selectSettingsRepo().recordBulkImport(params),
};

export const auditLogRepository: AuditLogRepository = {
  list: (options) => selectAuditLogRepo().list(options),
  append: (input) => selectAuditLogRepo().append(input),
};
