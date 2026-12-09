import { HttpError, type HttpClientInterface } from '@repo/headless/http';
import { formatDate } from '@/shared/lib';
import { createBillingApi } from '@/features/billing-management/api/billing.api';
import type {
  BillingAccount,
  BillingAccountDto,
  BillingInvoice,
  BillingInvoiceDto,
  BillingPlan,
  BillingServiceResult,
  PaymentStatus,
  PaymentStatusFilter,
} from '@/features/billing-management/model/billing.types';

const VALID_PLANS = new Set<BillingPlan>(['Starter', 'Pro', 'Enterprise']);
const VALID_STATUSES = new Set<PaymentStatus>(['paid', 'pending', 'overdue']);

function extractHttpError(
  error: unknown,
  fallbackMessage: string,
): { errorCode: string; message: string } {
  if (error instanceof HttpError) {
    const body = error.body as { code?: unknown; message?: unknown } | undefined;
    return {
      errorCode: typeof body?.code === 'string' && body.code ? body.code : `HTTP_${error.status}`,
      message:
        typeof body?.message === 'string' && body.message ? body.message : fallbackMessage,
    };
  }
  return {
    errorCode: 'NETWORK_ERROR',
    message: error instanceof Error && error.message ? error.message : fallbackMessage,
  };
}

function toInvoiceDomain(dto: BillingInvoiceDto): BillingInvoice {
  const amountUsd = typeof dto.amountUsd === 'number' && Number.isFinite(dto.amountUsd)
    ? dto.amountUsd
    : 0;
  const status: PaymentStatus =
    dto.status && VALID_STATUSES.has(dto.status) ? dto.status : 'pending';
  return {
    invoiceId: dto.invoiceId ?? '',
    issuedAt: dto.issuedAt ? formatDate(dto.issuedAt) : '-',
    amountUsd,
    formattedAmount: `$${amountUsd.toLocaleString('en-US')}`,
    status,
  };
}

export function toBillingDomain(dto: BillingAccountDto): BillingAccount {
  const plan: BillingPlan = dto.plan && VALID_PLANS.has(dto.plan) ? dto.plan : 'Starter';
  const paymentStatus: PaymentStatus =
    dto.paymentStatus && VALID_STATUSES.has(dto.paymentStatus) ? dto.paymentStatus : 'pending';
  const monthlyAmountUsd =
    typeof dto.monthlyAmountUsd === 'number' && Number.isFinite(dto.monthlyAmountUsd)
      ? dto.monthlyAmountUsd
      : 0;

  return {
    accountId: dto.accountId ?? '',
    ownerDisplayName: (dto.ownerDisplayName ?? '-').trim() || '-',
    billingEmail: (dto.billingEmail ?? '').trim().toLowerCase(),
    plan,
    monthlyAmountUsd,
    formattedMonthlyAmount: `$${monthlyAmountUsd.toLocaleString('en-US')}/mo`,
    paymentStatus,
    nextBillingDate: dto.nextBillingDate ? formatDate(dto.nextBillingDate) : '-',
    paymentMethod: (dto.paymentMethod ?? '-').trim() || '-',
    invoices: Array.isArray(dto.invoices) ? dto.invoices.map(toInvoiceDomain) : [],
  };
}

export function filterAccountsByStatus(
  accounts: ReadonlyArray<BillingAccount>,
  filter: PaymentStatusFilter,
): BillingAccount[] {
  if (filter === 'all') {
    return [...accounts];
  }
  return accounts.filter((account) => account.paymentStatus === filter);
}

/** Pure TS DI billing service: absorbs HTTP errors and hardens DTO defaults. */
export function createBillingService(http: HttpClientInterface) {
  const api = createBillingApi(http);

  return {
    async listAccounts(): Promise<BillingServiceResult<BillingAccount[]>> {
      try {
        const dtos = await api.fetchAccounts();
        const accounts = Array.isArray(dtos) ? dtos.map(toBillingDomain) : [];
        return { ok: true, data: accounts };
      } catch (error) {
        return {
          ok: false,
          ...extractHttpError(error, '청구 내역을 불러오지 못했습니다.'),
        };
      }
    },

    async changePlan(
      accountId: string,
      nextPlan: BillingPlan,
    ): Promise<BillingServiceResult<BillingAccount>> {
      if (!accountId) {
        return { ok: false, errorCode: 'INVALID_ACCOUNT_ID', message: '청구 계정 ID가 필요합니다.' };
      }
      if (!VALID_PLANS.has(nextPlan)) {
        return {
          ok: false,
          errorCode: 'INVALID_PLAN',
          message: `허용되지 않은 요금제입니다: ${String(nextPlan)}`,
        };
      }

      try {
        const updated = await api.updatePlan(accountId, nextPlan);
        return { ok: true, data: toBillingDomain(updated) };
      } catch (error) {
        return {
          ok: false,
          ...extractHttpError(error, '요금제 변경에 실패했습니다.'),
        };
      }
    },
  };
}
