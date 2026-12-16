import { NextResponse } from 'next/server';
import { resolveStorageBackend } from '@/app/api/_db/client';
import { withApiObservability } from '@/app/api/_lib/observability';
import { auditLogRepository } from '@/app/api/_lib/repositories';
import type { AuditResource } from '@/app/api/_mock/auditStore';

export const dynamic = 'force-dynamic';

const ALLOWED_RESOURCES = new Set<AuditResource>(['users', 'billing', 'settings', 'system']);

function parseLimit(raw: string | null): number {
  if (!raw) return 50;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return 50;
  return Math.min(200, parsed);
}

function parseResource(raw: string | null): AuditResource | undefined {
  if (!raw) return undefined;
  return ALLOWED_RESOURCES.has(raw as AuditResource) ? (raw as AuditResource) : undefined;
}

/** Returns recent persisted audit log entries sorted newest-first. */
export const GET = withApiObservability({ route: '/api/audit-logs' }, async (request) => {
  const url = new URL(request.url);
  const limit = parseLimit(url.searchParams.get('limit'));
  const resource = parseResource(url.searchParams.get('resource'));

  const items = await auditLogRepository.list({
    limit,
    resource,
    order: 'desc',
  });

  return NextResponse.json(
    {
      items,
      storage: resolveStorageBackend(),
    },
    {
      headers: {
        'Cache-Control': 'no-store',
      },
    },
  );
});
