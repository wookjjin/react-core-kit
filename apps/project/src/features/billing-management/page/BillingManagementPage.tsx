import { getServerRequest } from '@/shared/request/server';
import { BillingManagementView } from '@/features/billing-management/components/BillingManagementView';
import { createBillingService } from '@/features/billing-management/service/billing.service';

/** RSC entry point: fetches initial billing accounts on the server with isolated per-request HttpClient. */
export async function BillingManagementPage() {
  const serverRequest = await getServerRequest();
  const result = await createBillingService(serverRequest).listAccounts();

  return (
    <BillingManagementView
      initialAccounts={result.ok ? result.data : []}
      initialError={result.ok ? null : result.message}
    />
  );
}
