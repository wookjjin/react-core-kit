export type WorkspaceTeamId = 'platform' | 'product' | 'design' | 'security' | 'finance';

export interface BulkImportSummaryDto {
  fileName?: string;
  importedCount?: number;
  importedAt?: string;
}

export interface WorkspaceSettingsDto {
  workspaceName?: string;
  seatLimit?: number;
  alertThresholdPct?: number;
  defaultTeams?: WorkspaceTeamId[];
  lastBulkImport?: BulkImportSummaryDto | null;
  updatedAt?: string;
}

export interface BulkImportSummary {
  fileName: string;
  importedCount: number;
  importedAtLabel: string;
}

export interface WorkspaceSettings {
  workspaceName: string;
  seatLimit: number;
  alertThresholdPct: number;
  defaultTeams: WorkspaceTeamId[];
  lastBulkImport: BulkImportSummary | null;
  updatedAtLabel: string;
}

export interface UpdateWorkspaceSettingsInput {
  seatLimit: number;
  alertThresholdPct: number;
  defaultTeams: WorkspaceTeamId[];
}

export interface BulkImportInput {
  fileName: string;
  rowCount: number;
}

export type SettingsServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; errorCode: string; message: string };
