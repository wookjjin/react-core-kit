import { getServerRequest } from '@/shared/request/server';
import { WorkspaceSettingsView } from '@/features/workspace-settings/components/WorkspaceSettingsView';
import {
  createSettingsService,
  DEFAULT_WORKSPACE_SETTINGS,
} from '@/features/workspace-settings/service/settings.service';

/** RSC entry point: fetches workspace settings per request with isolated HttpClient. */
export async function WorkspaceSettingsPage() {
  const serverRequest = await getServerRequest();
  const result = await createSettingsService(serverRequest).getSettings();

  return (
    <WorkspaceSettingsView
      initialSettings={result.ok ? result.data : DEFAULT_WORKSPACE_SETTINGS}
      initialError={result.ok ? null : result.message}
    />
  );
}
