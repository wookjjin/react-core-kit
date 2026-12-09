import type { HttpClientInterface } from '@repo/headless/http';
import type { BillingAccountDto, BillingPlan } from '@/features/billing-management/model/billing.types';

export function createBillingApi(http: HttpClientInterface) {
  return {
    fetchAccounts: () => http.get<BillingAccountDto[]>('/billing'),
    updatePlan: (accountId: string, plan: BillingPlan) =>
      http.patch<BillingAccountDto>(`/billing/${accountId}/plan`, { plan }),
  };
}
