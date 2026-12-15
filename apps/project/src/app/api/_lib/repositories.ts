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

export const userRepository: UserRepository = {
  list: async () => listMockUsers(),
  findById: async (id) => findMockUserById(id),
  findByEmail: async (email) => findMockUserByEmail(email),
  create: async (params) => createMockUser(params),
  updateRole: async (id, role) => updateMockUserRole(id, role),
  updateStatus: async (id, status) => updateMockUserStatus(id, status),
  bulkUpdate: async (params) => bulkUpdateMockUsers(params),
};

export const billingRepository: BillingRepository = {
  list: async () => listMockBillingAccounts(),
  updatePlan: async (accountId, plan) => updateMockBillingPlan(accountId, plan),
};

export const settingsRepository: SettingsRepository = {
  get: async () => getMockWorkspaceSettings(),
  update: async (patch) => updateMockWorkspaceSettings(patch),
  recordBulkImport: async (params) => recordMockBulkImport(params),
};
