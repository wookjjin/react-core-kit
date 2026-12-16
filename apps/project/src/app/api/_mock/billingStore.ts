export type MockBillingPlan = 'Starter' | 'Pro' | 'Enterprise';
export type MockPaymentStatus = 'paid' | 'pending' | 'overdue';

export interface MockBillingInvoiceRecord {
  invoiceId: string;
  issuedAt: string;
  amountUsd: number;
  status: MockPaymentStatus;
}

export interface MockBillingAccountRecord {
  accountId: string;
  ownerDisplayName: string;
  billingEmail: string;
  plan: MockBillingPlan;
  monthlyAmountUsd: number;
  paymentStatus: MockPaymentStatus;
  nextBillingDate: string;
  paymentMethod: string;
  invoices: MockBillingInvoiceRecord[];
}

export const PLAN_PRICE_USD: Record<MockBillingPlan, number> = {
  Starter: 29,
  Pro: 79,
  Enterprise: 490,
};

export const INITIAL_MOCK_BILLING_ACCOUNTS: ReadonlyArray<MockBillingAccountRecord> = [
  {
    accountId: 'bil_101',
    ownerDisplayName: '김서연',
    billingEmail: 'seoyeon.kim@example.com',
    plan: 'Enterprise',
    monthlyAmountUsd: 490,
    paymentStatus: 'paid',
    nextBillingDate: '2027-01-01',
    paymentMethod: 'Visa •••• 4242',
    invoices: [
      {
        invoiceId: 'INV-2026-1201',
        issuedAt: '2026-12-01',
        amountUsd: 490,
        status: 'paid',
      },
      {
        invoiceId: 'INV-2026-1101',
        issuedAt: '2026-11-01',
        amountUsd: 490,
        status: 'paid',
      },
    ],
  },
  {
    accountId: 'bil_102',
    ownerDisplayName: '이도현',
    billingEmail: 'dohyun.lee@example.com',
    plan: 'Pro',
    monthlyAmountUsd: 79,
    paymentStatus: 'pending',
    nextBillingDate: '2026-12-15',
    paymentMethod: 'Mastercard •••• 8810',
    invoices: [
      {
        invoiceId: 'INV-2026-1215',
        issuedAt: '2026-12-01',
        amountUsd: 79,
        status: 'pending',
      },
      {
        invoiceId: 'INV-2026-1115',
        issuedAt: '2026-11-01',
        amountUsd: 79,
        status: 'paid',
      },
    ],
  },
];

const STORE_KEY = '__coreConsoleMockBillingStore' as const;

interface MockBillingStoreState {
  accounts: MockBillingAccountRecord[];
}

const globalStoreHost = globalThis as typeof globalThis & {
  [STORE_KEY]?: MockBillingStoreState;
};

function cloneAccount(account: MockBillingAccountRecord): MockBillingAccountRecord {
  return {
    ...account,
    invoices: account.invoices.map((invoice) => ({ ...invoice })),
  };
}

function getStore(): MockBillingStoreState {
  if (!globalStoreHost[STORE_KEY]) {
    globalStoreHost[STORE_KEY] = {
      accounts: INITIAL_MOCK_BILLING_ACCOUNTS.map(cloneAccount),
    };
  }
  return globalStoreHost[STORE_KEY];
}

export function listMockBillingAccounts(): MockBillingAccountRecord[] {
  return getStore().accounts.map(cloneAccount);
}

export function updateMockBillingPlan(
  accountId: string,
  plan: MockBillingPlan,
): MockBillingAccountRecord | null {
  const target = getStore().accounts.find((account) => account.accountId === accountId);
  if (!target) {
    return null;
  }
  target.plan = plan;
  target.monthlyAmountUsd = PLAN_PRICE_USD[plan];
  return cloneAccount(target);
}
