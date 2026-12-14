import { NextResponse } from 'next/server';
import { requireRole } from '@/app/api/_lib/auth';
import { settingsRepository } from '@/app/api/_lib/repositories';
import { parseValidatedBody } from '@/app/api/_lib/request';
import { bulkImportSchema } from '@/app/api/_lib/schemas';

export async function POST(request: Request) {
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

  return NextResponse.json(updated, { status: 201 });
}
