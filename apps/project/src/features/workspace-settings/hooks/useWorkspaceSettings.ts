'use client';

import { useCallback, useMemo, useState } from 'react';
import { clientRequest } from '@/shared/request/client';
import type {
  BulkImportInput,
  UpdateWorkspaceSettingsInput,
  WorkspaceSettings,
} from '@/features/workspace-settings/model/settings.types';
import { createSettingsService } from '@/features/workspace-settings/service/settings.service';

export function useWorkspaceSettings(initialSettings: WorkspaceSettings) {
  const [settings, setSettings] = useState<WorkspaceSettings>(initialSettings);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const service = useMemo(() => createSettingsService(clientRequest), []);

  const saveSettings = useCallback(
    async (input: UpdateWorkspaceSettingsInput): Promise<WorkspaceSettings | null> => {
      setError(null);
      setSaving(true);
      const result = await service.saveSettings(input);
      setSaving(false);

      if (!result.ok) {
        setError(result.message);
        return null;
      }

      setSettings(result.data);
      return result.data;
    },
    [service],
  );

  const runBulkImport = useCallback(
    async (input: BulkImportInput): Promise<WorkspaceSettings | null> => {
      setError(null);
      setImporting(true);
      const result = await service.runBulkImport(input);
      setImporting(false);

      if (!result.ok) {
        setError(result.message);
        return null;
      }

      setSettings(result.data);
      return result.data;
    },
    [service],
  );

  return {
    settings,
    saving,
    importing,
    error,
    saveSettings,
    runBulkImport,
  };
}
