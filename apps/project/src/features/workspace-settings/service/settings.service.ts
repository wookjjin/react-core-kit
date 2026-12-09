import { HttpError, type HttpClientInterface } from '@repo/headless/http';
import { formatDate } from '@/shared/lib';
import { createSettingsApi } from '@/features/workspace-settings/api/settings.api';
import type {
  BulkImportInput,
  SettingsServiceResult,
  UpdateWorkspaceSettingsInput,
  WorkspaceSettings,
  WorkspaceSettingsDto,
  WorkspaceTeamId,
} from '@/features/workspace-settings/model/settings.types';

const VALID_TEAMS = new Set<WorkspaceTeamId>([
  'platform',
  'product',
  'design',
  'security',
  'finance',
]);

export const DEFAULT_WORKSPACE_SETTINGS: WorkspaceSettings = {
  workspaceName: 'Core Workspace',
  seatLimit: 20,
  alertThresholdPct: 80,
  defaultTeams: ['platform', 'product'],
  lastBulkImport: null,
  updatedAtLabel: '-',
};

function extractHttpError(
  error: unknown,
  fallbackMessage: string,
): { errorCode: string; message: string } {
  if (error instanceof HttpError) {
    const body = error.body as { code?: unknown; message?: unknown } | undefined;
    return {
      errorCode: typeof body?.code === 'string' && body.code ? body.code : `HTTP_${error.status}`,
      message:
        typeof body?.message === 'string' && body.message ? body.message : fallbackMessage,
    };
  }
  return {
    errorCode: 'NETWORK_ERROR',
    message: error instanceof Error && error.message ? error.message : fallbackMessage,
  };
}

export function toSettingsDomain(dto: WorkspaceSettingsDto): WorkspaceSettings {
  const seatLimit =
    typeof dto.seatLimit === 'number' && Number.isFinite(dto.seatLimit) ? dto.seatLimit : 20;
  const alertThresholdPct =
    typeof dto.alertThresholdPct === 'number' && Number.isFinite(dto.alertThresholdPct)
      ? dto.alertThresholdPct
      : 80;
  const defaultTeams: WorkspaceTeamId[] = Array.isArray(dto.defaultTeams)
    ? Array.from(new Set(dto.defaultTeams.filter((team): team is WorkspaceTeamId => VALID_TEAMS.has(team))))
    : ['platform'];

  const lastBulkImport =
    dto.lastBulkImport && typeof dto.lastBulkImport.fileName === 'string'
      ? {
          fileName: dto.lastBulkImport.fileName.trim() || 'import.csv',
          importedCount:
            typeof dto.lastBulkImport.importedCount === 'number' &&
            Number.isFinite(dto.lastBulkImport.importedCount)
              ? dto.lastBulkImport.importedCount
              : 0,
          importedAtLabel: dto.lastBulkImport.importedAt
            ? formatDate(dto.lastBulkImport.importedAt)
            : '-',
        }
      : null;

  return {
    workspaceName: (dto.workspaceName ?? 'Core Workspace').trim() || 'Core Workspace',
    seatLimit,
    alertThresholdPct,
    defaultTeams: defaultTeams.length > 0 ? defaultTeams : ['platform'],
    lastBulkImport,
    updatedAtLabel: dto.updatedAt ? formatDate(dto.updatedAt) : '-',
  };
}

/** Pure TS DI settings service: absorbs HTTP errors, validates policy bounds, and maps DTOs. */
export function createSettingsService(http: HttpClientInterface) {
  const api = createSettingsApi(http);

  return {
    async getSettings(): Promise<SettingsServiceResult<WorkspaceSettings>> {
      try {
        const dto = await api.fetchSettings();
        return { ok: true, data: toSettingsDomain(dto) };
      } catch (error) {
        return {
          ok: false,
          ...extractHttpError(error, '워크스페이스 설정을 불러오지 못했습니다.'),
        };
      }
    },

    async saveSettings(
      input: UpdateWorkspaceSettingsInput,
    ): Promise<SettingsServiceResult<WorkspaceSettings>> {
      if (input.seatLimit < 10 || input.seatLimit > 100) {
        return {
          ok: false,
          errorCode: 'INVALID_SEAT_LIMIT',
          message: '최대 좌석 수는 10석~100석 사이여야 합니다.',
        };
      }
      if (input.alertThresholdPct < 50 || input.alertThresholdPct > 95) {
        return {
          ok: false,
          errorCode: 'INVALID_THRESHOLD',
          message: '알림 임계값은 50%~95% 사이여야 합니다.',
        };
      }
      const uniqueTeams = Array.from(
        new Set(input.defaultTeams.filter((team) => VALID_TEAMS.has(team))),
      );
      if (uniqueTeams.length === 0) {
        return {
          ok: false,
          errorCode: 'INVALID_TEAMS',
          message: '기본 배정 팀을 최소 1개 이상 선택해 주세요.',
        };
      }

      try {
        const updated = await api.updateSettings({
          seatLimit: input.seatLimit,
          alertThresholdPct: input.alertThresholdPct,
          defaultTeams: uniqueTeams,
        });
        return { ok: true, data: toSettingsDomain(updated) };
      } catch (error) {
        return {
          ok: false,
          ...extractHttpError(error, '워크스페이스 설정을 저장하지 못했습니다.'),
        };
      }
    },

    async runBulkImport(
      input: BulkImportInput,
    ): Promise<SettingsServiceResult<WorkspaceSettings>> {
      const trimmedFileName = input.fileName.trim();
      if (!trimmedFileName || !trimmedFileName.toLowerCase().endsWith('.csv')) {
        return {
          ok: false,
          errorCode: 'INVALID_CSV_FILE',
          message: '.csv 형식의 파일만 일괄 초대할 수 있습니다.',
        };
      }
      if (!Number.isInteger(input.rowCount) || input.rowCount < 1 || input.rowCount > 500) {
        return {
          ok: false,
          errorCode: 'INVALID_ROW_COUNT',
          message: '가져올 멤버 수는 1명~500명 사이여야 합니다.',
        };
      }

      try {
        const updated = await api.submitBulkImport({
          fileName: trimmedFileName,
          rowCount: input.rowCount,
        });
        return { ok: true, data: toSettingsDomain(updated) };
      } catch (error) {
        return {
          ok: false,
          ...extractHttpError(error, 'CSV 일괄 초대에 실패했습니다.'),
        };
      }
    },
  };
}
