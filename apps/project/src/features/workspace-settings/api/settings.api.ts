import type { HttpClientInterface } from '@repo/headless/http';
import type {
  BulkImportInput,
  UpdateWorkspaceSettingsInput,
  WorkspaceSettingsDto,
} from '@/features/workspace-settings/model/settings.types';

/** Pure API factory bound to an injected HttpClient (safe on RSC, Client, and tests). */
export function createSettingsApi(http: HttpClientInterface) {
  return {
    fetchSettings: () => http.get<WorkspaceSettingsDto>('/settings'),
    updateSettings: (input: UpdateWorkspaceSettingsInput) =>
      http.patch<WorkspaceSettingsDto>('/settings', input),
    submitBulkImport: (input: BulkImportInput) =>
      http.post<WorkspaceSettingsDto>('/settings/bulk-import', input),
  };
}
