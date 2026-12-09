import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/** Container / load-balancer liveness health check endpoint. */
export async function GET() {
  return NextResponse.json(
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
  );
}
