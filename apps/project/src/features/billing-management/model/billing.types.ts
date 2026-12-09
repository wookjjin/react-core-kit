export type BillingPlan = 'Starter' | 'Pro' | 'Enterprise';
export type PaymentStatus = 'paid' | 'pending' | 'overdue';
export type PaymentStatusFilter = 'all' | PaymentStatus;

export interface BillingInvoiceDto {
  invoiceId?: string;
  issuedAt?: string;
  amountUsd?: number;
  status?: PaymentStatus;
}

export interface BillingAccountDto {
  accountId?: string;
  ownerDisplayName?: string;
  billingEmail?: string;
  plan?: BillingPlan;
  monthlyAmountUsd?: number;
  paymentStatus?: PaymentStatus;
  nextBillingDate?: string;
  paymentMethod?: string;
  invoices?: BillingInvoiceDto[];
}

export interface BillingInvoice {
  invoiceId: string;
  issuedAt: string;
  amountUsd: number;
  formattedAmount: string;
  status: PaymentStatus;
}

/** Intentionally owned by billing-management to keep vertical slices 100% removable. */
export interface BillingAccount {
  accountId: string;
  ownerDisplayName: string;
  billingEmail: string;
  plan: BillingPlan;
  monthlyAmountUsd: number;
  formattedMonthlyAmount: string;
  paymentStatus: PaymentStatus;
  nextBillingDate: string;
  paymentMethod: string;
  invoices: BillingInvoice[];
}

export type BillingServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; errorCode: string; message: string };
