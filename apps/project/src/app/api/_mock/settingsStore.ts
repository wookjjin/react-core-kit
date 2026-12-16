export type MockWorkspaceTeamId = 'platform' | 'product' | 'design' | 'security' | 'finance';

export interface MockBulkImportSummary {
  fileName: string;
  importedCount: number;
  importedAt: string;
}

export interface MockWorkspaceSettingsRecord {
  workspaceName: string;
  seatLimit: number;
  alertThresholdPct: number;
  defaultTeams: MockWorkspaceTeamId[];
  lastBulkImport: MockBulkImportSummary | null;
  updatedAt: string;
}

export const ALLOWED_WORKSPACE_TEAMS = new Set<MockWorkspaceTeamId>([
  'platform',
  'product',
  'design',
  'security',
  'finance',
]);

export const INITIAL_MOCK_WORKSPACE_SETTINGS: MockWorkspaceSettingsRecord = {
  workspaceName: 'Core Workspace',
  seatLimit: 20,
  alertThresholdPct: 80,
  defaultTeams: ['platform', 'product'],
  lastBulkImport: null,
  updatedAt: '2026-12-01T09:00:00.000Z',
};

const STORE_KEY = '__coreConsoleMockSettingsStore' as const;

interface MockSettingsStoreState {
  settings: MockWorkspaceSettingsRecord;
}

const globalStoreHost = globalThis as typeof globalThis & {
  [STORE_KEY]?: MockSettingsStoreState;
};

function cloneSettings(record: MockWorkspaceSettingsRecord): MockWorkspaceSettingsRecord {
  return {
    ...record,
    defaultTeams: [...record.defaultTeams],
    lastBulkImport: record.lastBulkImport ? { ...record.lastBulkImport } : null,
  };
}

function getStore(): MockSettingsStoreState {
  if (!globalStoreHost[STORE_KEY]) {
    globalStoreHost[STORE_KEY] = {
      settings: cloneSettings(INITIAL_MOCK_WORKSPACE_SETTINGS),
    };
  }
  return globalStoreHost[STORE_KEY];
}

export function getMockWorkspaceSettings(): MockWorkspaceSettingsRecord {
  return cloneSettings(getStore().settings);
}

export function updateMockWorkspaceSettings(patch: {
  seatLimit: number;
  alertThresholdPct: number;
  defaultTeams: MockWorkspaceTeamId[];
}): MockWorkspaceSettingsRecord {
  const store = getStore();
  store.settings = {
    ...store.settings,
    seatLimit: patch.seatLimit,
    alertThresholdPct: patch.alertThresholdPct,
    defaultTeams: [...patch.defaultTeams],
    updatedAt: new Date().toISOString(),
  };
  return cloneSettings(store.settings);
}

export function recordMockBulkImport(params: {
  fileName: string;
  importedCount: number;
}): MockWorkspaceSettingsRecord {
  const store = getStore();
  const now = new Date().toISOString();
  store.settings = {
    ...store.settings,
    lastBulkImport: {
      fileName: params.fileName,
      importedCount: params.importedCount,
      importedAt: now,
    },
    updatedAt: now,
  };
  return cloneSettings(store.settings);
}
