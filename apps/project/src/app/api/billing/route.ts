import { NextResponse } from 'next/server';
import { listMockBillingAccounts } from '@/app/api/_mock/billingStore';

export async function GET() {
  return NextResponse.json(listMockBillingAccounts());
}
