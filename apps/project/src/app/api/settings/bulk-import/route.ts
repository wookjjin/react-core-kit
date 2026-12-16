import { NextResponse } from 'next/server';
import { requireRole } from '@/app/api/_lib/auth';
import { withApiObservability } from '@/app/api/_lib/observability';
import { auditLogRepository, settingsRepository } from '@/app/api/_lib/repositories';
import { parseValidatedBody } from '@/app/api/_lib/request';
import { bulkImportSchema } from '@/app/api/_lib/schemas';

export const POST = withApiObservability(
  { route: '/api/settings/bulk-import', mutating: true },
  async (request, _context, { requestId }) => {
    const auth = requireRole(request, ['admin']);
    if (!auth.ok) {
      return auth.response;
    }

    const parsed = await parseValidatedBody(request, bulkImportSchema, (issue) => {
      const field = issue.path[0];
      if (field === 'rowCount') {
        return { code: 'INVALID_ROW_COUNT', message: issue.message };
      }
      return { code: 'INVALID_CSV_FILE', message: '.csv 형식의 파일만 일괄 초대할 수 있습니다.' };
    });
    if (!parsed.ok) {
      return parsed.response;
    }

    const updated = await settingsRepository.recordBulkImport({
      fileName: parsed.data.fileName,
      importedCount: parsed.data.rowCount,
    });

    await auditLogRepository.append({
      actor: auth.session.name,
      actorRole: auth.session.role,
      resource: 'settings',
      action: `CSV 일괄 초대 기록 (${parsed.data.rowCount}건)`,
      target: parsed.data.fileName,
      tone: 'success',
      requestId,
    });

    return NextResponse.json(updated, { status: 201 });
  },
);
