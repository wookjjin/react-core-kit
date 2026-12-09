import { NextResponse } from 'next/server';
import { recordMockBulkImport } from '@/app/api/_mock/settingsStore';

export async function POST(request: Request) {
  const payload = (await request.json()) as {
    fileName?: unknown;
    rowCount?: unknown;
  };

  const fileName = typeof payload.fileName === 'string' ? payload.fileName.trim() : '';
  const rowCount = payload.rowCount;

  if (!fileName || !fileName.toLowerCase().endsWith('.csv')) {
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
