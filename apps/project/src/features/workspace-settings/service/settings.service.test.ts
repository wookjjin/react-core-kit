import { describe, expect, it, vi } from 'vitest';
import { HttpError, type HttpClientInterface } from '@repo/headless/http';
import type { WorkspaceSettingsDto } from '@/features/workspace-settings/model/settings.types';
import { createSettingsService } from './settings.service';

function createFakeHttp(overrides: Partial<HttpClientInterface> = {}): HttpClientInterface {
  return {
    request: vi.fn(),
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    ...overrides,
  };
}

describe('settings.service', () => {
  it('maps WorkspaceSettingsDto and handles HttpError fallback on getSettings', async () => {
    const okDto: WorkspaceSettingsDto = {
      workspaceName: ' Core Console ',
      seatLimit: 35,
      alertThresholdPct: 85,
      defaultTeams: ['platform', 'security', 'platform'],
      lastBulkImport: {
        fileName: 'members.csv',
        importedCount: 12,
        importedAt: '2026-12-05T10:00:00.000Z',
      },
      updatedAt: '2026-12-08T10:00:00.000Z',
    };

    const okService = createSettingsService(
      createFakeHttp({ get: vi.fn().mockResolvedValue(okDto) }),
    );
    await expect(okService.getSettings()).resolves.toEqual({
      ok: true,
      data: {
        workspaceName: 'Core Console',
        seatLimit: 35,
        alertThresholdPct: 85,
        defaultTeams: ['platform', 'security'],
        lastBulkImport: {
          fileName: 'members.csv',
          importedCount: 12,
          importedAtLabel: '2026-12-05',
        },
        updatedAtLabel: '2026-12-08',
      },
    });

    const failService = createSettingsService(
      createFakeHttp({
        get: vi.fn().mockRejectedValue(
          new HttpError({ status: 503, statusText: 'Unavailable', url: '/settings', body: null }),
        ),
      }),
    );
    await expect(failService.getSettings()).resolves.toEqual({
      ok: false,
      errorCode: 'HTTP_503',
      message: '워크스페이스 설정을 불러오지 못했습니다.',
    });
  });

  it('validates saveSettings bounds and submits sanitized teams to BFF patch', async () => {
    const patchSpy = vi.fn().mockResolvedValue({
      workspaceName: 'Core Workspace',
      seatLimit: 50,
      alertThresholdPct: 90,
      defaultTeams: ['design', 'finance'],
      lastBulkImport: null,
      updatedAt: '2026-12-09T00:00:00.000Z',
    } satisfies WorkspaceSettingsDto);

    const service = createSettingsService(createFakeHttp({ patch: patchSpy }));

    await expect(
      service.saveSettings({ seatLimit: 5, alertThresholdPct: 80, defaultTeams: ['platform'] }),
    ).resolves.toEqual({
      ok: false,
      errorCode: 'INVALID_SEAT_LIMIT',
      message: '최대 좌석 수는 10석~100석 사이여야 합니다.',
    });
    await expect(
      service.saveSettings({ seatLimit: 25, alertThresholdPct: 40, defaultTeams: ['platform'] }),
    ).resolves.toEqual({
      ok: false,
      errorCode: 'INVALID_THRESHOLD',
      message: '알림 임계값은 50%~95% 사이여야 합니다.',
    });
    await expect(
      service.saveSettings({ seatLimit: 25, alertThresholdPct: 80, defaultTeams: [] }),
    ).resolves.toEqual({
      ok: false,
      errorCode: 'INVALID_TEAMS',
      message: '기본 배정 팀을 최소 1개 이상 선택해 주세요.',
    });
    expect(patchSpy).not.toHaveBeenCalled();

    const saved = await service.saveSettings({
      seatLimit: 50,
      alertThresholdPct: 90,
      defaultTeams: ['design', 'finance', 'design'],
    });
    expect(patchSpy).toHaveBeenCalledWith('/settings', {
      seatLimit: 50,
      alertThresholdPct: 90,
      defaultTeams: ['design', 'finance'],
    });
    expect(saved).toMatchObject({
      ok: true,
      data: { seatLimit: 50, alertThresholdPct: 90, defaultTeams: ['design', 'finance'] },
    });
  });

  it('validates csv filename and submits bulk import', async () => {
    const postSpy = vi.fn().mockResolvedValue({
      workspaceName: 'Core Workspace',
      seatLimit: 20,
      alertThresholdPct: 80,
      defaultTeams: ['platform'],
      lastBulkImport: {
        fileName: 'team-onboarding.csv',
        importedCount: 8,
        importedAt: '2026-12-09T09:00:00.000Z',
      },
      updatedAt: '2026-12-09T09:00:00.000Z',
    } satisfies WorkspaceSettingsDto);

    const service = createSettingsService(createFakeHttp({ post: postSpy }));

    await expect(service.runBulkImport({ fileName: 'users.xlsx', rowCount: 5 })).resolves.toEqual({
      ok: false,
      errorCode: 'INVALID_CSV_FILE',
      message: '.csv 형식의 파일만 일괄 초대할 수 있습니다.',
    });
    expect(postSpy).not.toHaveBeenCalled();

    const imported = await service.runBulkImport({ fileName: ' team-onboarding.csv ', rowCount: 8 });
    expect(postSpy).toHaveBeenCalledWith('/settings/bulk-import', {
      fileName: 'team-onboarding.csv',
      rowCount: 8,
    });
    expect(imported).toMatchObject({
      ok: true,
      data: {
        lastBulkImport: {
          fileName: 'team-onboarding.csv',
          importedCount: 8,
          importedAtLabel: '2026-12-09',
        },
      },
    });
  });
});
