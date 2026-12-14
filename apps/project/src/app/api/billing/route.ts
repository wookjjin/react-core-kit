import { NextResponse } from 'next/server';
import { billingRepository } from '@/app/api/_lib/repositories';

export async function GET() {
  return NextResponse.json(await billingRepository.list());
}
