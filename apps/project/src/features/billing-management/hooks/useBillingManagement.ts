'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { DateRange } from '@repo/core/ui';
import { clientRequest } from '@/shared/request/client';
import type {
  BillingAccount,
  BillingPlan,
  PaymentStatusFilter,
} from '@/features/billing-management/model/billing.types';
import {
  createBillingService,
  filterAccountsByStatus,
} from '@/features/billing-management/service/billing.service';

const EMPTY_RANGE: DateRange = { start: null, end: null };

export function useBillingManagement() {
  const [accounts, setAccounts] = useState<BillingAccount[]>([]);
  const [statusFilter, setStatusFilter] = useState<PaymentStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState<DateRange>(EMPTY_RANGE);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  const service = useMemo(() => createBillingService(clientRequest), []);

  const reload = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadCount((count) => count + 1);
  }, []);

  useEffect(() => {
    let active = true;
    void service.listAccounts().then((result) => {
      if (!active) return;
      if (result.ok) {
        setAccounts(result.data);
      } else {
        setError(result.message);
      }
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [reloadCount, service]);

  const changePlan = useCallback(
    async (accountId: string, nextPlan: BillingPlan): Promise<boolean> => {
      setError(null);
      setUpdatingId(accountId);
      const result = await service.changePlan(accountId, nextPlan);
      setUpdatingId(null);

      if (!result.ok) {
        setError(result.message);
        return false;
      }

      setAccounts((prev) =>
        prev.map((account) => (account.accountId === accountId ? result.data : account)),
      );
      return true;
    },
    [service],
  );

  const filteredAccounts = useMemo(() => {
    const byStatus = filterAccountsByStatus(accounts, statusFilter);
    const normalized = searchQuery.trim().toLowerCase();
    return byStatus.filter((item) => {
      if (
        normalized &&
        !item.ownerDisplayName.toLowerCase().includes(normalized) &&
        !item.plan.toLowerCase().includes(normalized)
      ) {
        return false;
      }
      if (dateRange.start && item.nextBillingDate < dateRange.start) {
        return false;
      }
      if (dateRange.end && item.nextBillingDate > dateRange.end) {
        return false;
      }
      return true;
    });
  }, [accounts, dateRange.end, dateRange.start, searchQuery, statusFilter]);

  const statusCounts = useMemo(
    () => ({
      all: accounts.length,
      paid: accounts.filter((item) => item.paymentStatus === 'paid').length,
      pending: accounts.filter((item) => item.paymentStatus === 'pending').length,
      overdue: accounts.filter((item) => item.paymentStatus === 'overdue').length,
    }),
    [accounts],
  );

  return {
    allAccounts: accounts,
    accounts: filteredAccounts,
    statusCounts,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    dateRange,
    setDateRange,
    loading,
    updatingId,
    error,
    reload,
    changePlan,
  };
}
