import { NextResponse } from 'next/server';
import { withApiObservability } from '@/app/api/_lib/observability';
import { billingRepository } from '@/app/api/_lib/repositories';

export const GET = withApiObservability({ route: '/api/billing' }, async () =>
  NextResponse.json(await billingRepository.list()),
);
