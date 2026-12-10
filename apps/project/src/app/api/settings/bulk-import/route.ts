import { NextResponse } from 'next/server';
import { MAX_FILE_NAME_LENGTH, parseJsonBody } from '@/app/api/_lib/request';
import { recordMockBulkImport } from '@/app/api/_mock/settingsStore';

export async function POST(request: Request) {
  const parsed = await parseJsonBody(request);
  if (!parsed.ok) {
    return parsed.response;
  }

  const payload = parsed.data;
  const fileName = typeof payload.fileName === 'string' ? payload.fileName.trim() : '';
  const rowCount = payload.rowCount;

  if (
    !fileName ||
    fileName.length > MAX_FILE_NAME_LENGTH ||
    /[/\\]/.test(fileName) ||
    !fileName.toLowerCase().endsWith('.csv')
  ) {
    return NextResponse.json(
      { code: 'INVALID_CSV_FILE', message: '.csv 형식의 파일만 일괄 초대할 수 있습니다.' },
      { status: 400 },
    );
  }

  if (
    typeof rowCount !== 'number' ||
    !Number.isInteger(rowCount) ||
    rowCount < 1 ||
    rowCount > 500
  ) {
    return NextResponse.json(
      { code: 'INVALID_ROW_COUNT', message: '가져올 멤버 수는 1명~500명 사이여야 합니다.' },
      { status: 400 },
    );
  }

  const updated = recordMockBulkImport({
    fileName,
    importedCount: rowCount,
  });

  return NextResponse.json(updated, { status: 201 });
}
