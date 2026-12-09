import { describe, expect, it, vi } from 'vitest';
import { HttpError, type HttpClientInterface } from '@repo/headless/http';
import type { BillingAccountDto, BillingPlan } from '@/features/billing-management/model/billing.types';
import { createBillingService, filterAccountsByStatus } from './billing.service';

function createFakeHttp(overrides: Partial<HttpClientInterface> = {}): HttpClientInterface {
  return {
    request: vi.fn(),
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    ...overrides,
  };
}

describe('billing.service', () => {
  it('maps BillingAccountDto list with invoices and filters by payment status', async () => {
    const mockDtos: BillingAccountDto[] = [
      {
        accountId: 'bil_101',
        ownerDisplayName: ' 김서연 ',
        billingEmail: 'SEOYEON@EXAMPLE.COM',
        plan: 'Enterprise',
        monthlyAmountUsd: 1200,
        paymentStatus: 'paid',
        nextBillingDate: '2027-01-01T00:00:00.000Z',
        paymentMethod: 'Visa •••• 4242',
        invoices: [
          {
            invoiceId: 'INV-2026-1201',
            issuedAt: '2026-12-01T00:00:00.000Z',
            amountUsd: 1200,
            status: 'paid',
          },
        ],
      },
      {
        accountId: 'bil_102',
        ownerDisplayName: '이도현',
        billingEmail: 'dohyun@example.com',
        plan: 'Pro',
        monthlyAmountUsd: 79,
        paymentStatus: 'pending',
        nextBillingDate: '2026-12-15',
        paymentMethod: 'Mastercard •••• 8810',
        invoices: [],
      },
    ];

    const service = createBillingService(
      createFakeHttp({ get: vi.fn().mockResolvedValue(mockDtos) }),
    );
    const result = await service.listAccounts();

    expect(result).toEqual({
      ok: true,
      data: [
        {
          accountId: 'bil_101',
          ownerDisplayName: '김서연',
          billingEmail: 'seoyeon@example.com',
          plan: 'Enterprise',
          monthlyAmountUsd: 1200,
          formattedMonthlyAmount: '$1,200/mo',
          paymentStatus: 'paid',
          nextBillingDate: '2027-01-01',
          paymentMethod: 'Visa •••• 4242',
          invoices: [
            {
              invoiceId: 'INV-2026-1201',
              issuedAt: '2026-12-01',
              amountUsd: 1200,
              formattedAmount: '$1,200',
              status: 'paid',
            },
          ],
        },
        {
          accountId: 'bil_102',
          ownerDisplayName: '이도현',
          billingEmail: 'dohyun@example.com',
          plan: 'Pro',
          monthlyAmountUsd: 79,
          formattedMonthlyAmount: '$79/mo',
          paymentStatus: 'pending',
          nextBillingDate: '2026-12-15',
          paymentMethod: 'Mastercard •••• 8810',
          invoices: [],
        },
      ],
    });

    if (result.ok) {
      expect(filterAccountsByStatus(result.data, 'paid')).toHaveLength(1);
      expect(filterAccountsByStatus(result.data, 'all')).toHaveLength(2);
    }
  });

  it('absorbs HttpError when listing billing accounts fails', async () => {
    const http = createFakeHttp({
      get: vi.fn().mockRejectedValue(
        new HttpError({ status: 500, statusText: 'Internal Server Error', url: '/billing', body: null }),
      ),
    });

    const result = await createBillingService(http).listAccounts();
    expect(result).toEqual({
      ok: false,
      errorCode: 'HTTP_500',
      message: '청구 내역을 불러오지 못했습니다.',
    });
  });

  it('validates accountId and plan before calling HTTP patch on changePlan', async () => {
    const patchSpy = vi.fn();
    const service = createBillingService(createFakeHttp({ patch: patchSpy }));

    await expect(service.changePlan('', 'Enterprise')).resolves.toEqual({
      ok: false,
      errorCode: 'INVALID_ACCOUNT_ID',
      message: '청구 계정 ID가 필요합니다.',
    });
    await expect(service.changePlan('bil_102', 'Legacy' as BillingPlan)).resolves.toEqual({
      ok: false,
      errorCode: 'INVALID_PLAN',
      message: '허용되지 않은 요금제입니다: Legacy',
    });
    expect(patchSpy).not.toHaveBeenCalled();
  });

  it('updates plan via BFF patch and extracts 404 HttpError message', async () => {
    const patchSpy = vi
      .fn()
      .mockResolvedValueOnce({
        accountId: 'bil_102',
        ownerDisplayName: '이도현',
        billingEmail: 'dohyun@example.com',
        plan: 'Enterprise',
        monthlyAmountUsd: 490,
        paymentStatus: 'pending',
        nextBillingDate: '2026-12-15',
        paymentMethod: 'Mastercard •••• 8810',
        invoices: [],
      } satisfies BillingAccountDto)
      .mockRejectedValueOnce(
        new HttpError({
          status: 404,
          statusText: 'Not Found',
          url: '/billing/missing/plan',
          body: { code: 'ACCOUNT_NOT_FOUND', message: '청구 계정을 찾을 수 없습니다.' },
        }),
      );

    const service = createBillingService(createFakeHttp({ patch: patchSpy }));

    const updated = await service.changePlan('bil_102', 'Enterprise');
    expect(patchSpy).toHaveBeenCalledWith('/billing/bil_102/plan', { plan: 'Enterprise' });
    expect(updated).toMatchObject({
      ok: true,
      data: {
        accountId: 'bil_102',
        plan: 'Enterprise',
        monthlyAmountUsd: 490,
        formattedMonthlyAmount: '$490/mo',
      },
    });

    const missing = await service.changePlan('missing', 'Starter');
    expect(missing).toEqual({
      ok: false,
      errorCode: 'ACCOUNT_NOT_FOUND',
      message: '청구 계정을 찾을 수 없습니다.',
    });
  });
});
