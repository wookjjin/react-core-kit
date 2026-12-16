import { NextResponse } from 'next/server';
import { withApiObservability } from '@/app/api/_lib/observability';

export const dynamic = 'force-dynamic';

/** Container / load-balancer liveness health check endpoint. */
export const GET = withApiObservability({ route: '/api/health' }, async () =>
  NextResponse.json(
    {
      status: 'ok',
      service: 'core-console',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
      },
    },
  ),
);
