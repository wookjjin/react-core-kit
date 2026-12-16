import { NextResponse } from 'next/server';
import { checkStorageHealth } from '@/app/api/_db/client';
import { withApiObservability } from '@/app/api/_lib/observability';

export const dynamic = 'force-dynamic';

/** Container / load-balancer liveness & storage readiness health check endpoint. */
export const GET = withApiObservability({ route: '/api/health' }, async () => {
  const storageHealth = await checkStorageHealth();
  const payload = {
    status: storageHealth.ok ? 'ok' : 'degraded',
    service: 'core-console',
    storage: storageHealth.storage,
    ...(storageHealth.ok ? {} : { error: 'Database connectivity check failed' }),
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
  };

  return NextResponse.json(payload, {
    status: storageHealth.ok ? 200 : 503,
    headers: {
      'Cache-Control': 'no-store',
    },
  });
});
