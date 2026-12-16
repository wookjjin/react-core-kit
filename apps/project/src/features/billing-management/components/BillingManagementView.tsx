'use client';

import { useMemo, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  Pagination,
  Table,
  Tabs,
  Tooltip,
  useToast,
  type BadgeVariant,
  type CoreTabItem,
  type CoreTableColumn,
  type DateRange,
} from '@repo/core/ui';
import { ProjectPanel, useConsoleSession } from '@/shared/ui';
import {
  BillingDetailDrawer,
  BillingOwnerButton,
} from '@/features/billing-management/components/BillingDetailDrawer';
import {
  BillingActiveFilters,
  BillingFilterActions,
} from '@/features/billing-management/components/BillingFilterActions';
import { BillingTableSkeleton } from '@/features/billing-management/components/BillingTableSkeleton';
import { useBillingManagement } from '@/features/billing-management/hooks/useBillingManagement';
import type {
  BillingAccount,
  BillingPlan,
  PaymentStatus,
  PaymentStatusFilter,
} from '@/features/billing-management/model/billing.types';

const PAYMENT_STATUS_BADGE: Record<
  PaymentStatus,
  { label: string; variant: BadgeVariant; tooltip: string }
> = {
  paid: { label: '결제 완료', variant: 'success', tooltip: '최근 청구 주기의 결제가 정상 처리되었습니다.' },
  pending: { label: '결제 대기', variant: 'warning', tooltip: '결제 승인 또는 자동 이체를 기다리고 있습니다.' },
  overdue: { label: '연체', variant: 'danger', tooltip: '결제 기한이 지났습니다. 결제 수단 확인이 필요합니다.' },
};

const PAGE_SIZE = 5;

export interface BillingManagementViewProps {
  initialAccounts: BillingAccount[];
  initialError?: string | null;
}

/** Client interactive view hydrated with SSR initial billing accounts. */
export function BillingManagementView({
  initialAccounts,
  initialError = null,
}: BillingManagementViewProps) {
  const { canManageBilling } = useConsoleSession();

  const {
    allAccounts,
    accounts,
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
  } = useBillingManagement(initialAccounts, initialError);

  const { toast } = useToast();
  const [currentPage, setCurrentPage] = useState(1);
  const [detailAccountId, setDetailAccountId] = useState<string | null>(null);

  const detailAccount = useMemo(
    () => allAccounts.find((item) => item.accountId === detailAccountId) ?? null,
    [allAccounts, detailAccountId],
  );

  const handleChangePlan = async (accountId: string, nextPlan: BillingPlan) => {
    const ok = await changePlan(accountId, nextPlan);
    if (ok) {
      toast({
        variant: 'success',
        title: '요금제를 변경했습니다.',
        description: `구독 요금제가 ${nextPlan}(으)로 업데이트되었습니다.`,
      });
    }
  };

  const handleStatusChange = (next: PaymentStatusFilter) => {
    setStatusFilter(next);
    setCurrentPage(1);
  };

  const handleSearchChange = (next: string) => {
    setSearchQuery(next);
    setCurrentPage(1);
  };

  const handleDateRangeChange = (next: DateRange) => {
    setDateRange(next);
    setCurrentPage(1);
  };

  const hasFilters =
    Boolean(searchQuery.trim()) ||
    Boolean(dateRange.start || dateRange.end) ||
    statusFilter !== 'all';

  const resetAllFilters = () => {
    setSearchQuery('');
    setDateRange({ start: null, end: null });
    setStatusFilter('all');
    setCurrentPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(accounts.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedAccounts = useMemo(
    () => accounts.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [accounts, safePage],
  );
  const isInitialError = Boolean(error) && statusCounts.all === 0 && !loading;

  const statusTabItems = useMemo<CoreTabItem[]>(
    () => [
      { value: 'all', label: `전체 (${statusCounts.all})` },
      { value: 'paid', label: `결제 완료 (${statusCounts.paid})` },
      { value: 'pending', label: `결제 대기 (${statusCounts.pending})` },
      { value: 'overdue', label: `연체 (${statusCounts.overdue})` },
    ],
    [statusCounts],
  );

  const columns = useMemo<CoreTableColumn<BillingAccount>[]>(
    () => [
      {
        id: 'ownerDisplayName',
        header: '계정 소유자',
        sortable: true,
        accessor: (row) => row.ownerDisplayName,
        cell: (row) => (
          <BillingOwnerButton
            name={row.ownerDisplayName}
            onClick={() => setDetailAccountId(row.accountId)}
          />
        ),
      },
      {
        id: 'plan',
        header: '요금제',
        sortable: true,
        accessor: (row) => row.plan,
        cell: (row) => row.plan,
      },
      {
        id: 'monthlyAmountUsd',
        header: '월 청구액',
        sortable: true,
        numeric: true,
        accessor: (row) => row.monthlyAmountUsd,
        cell: (row) => row.formattedMonthlyAmount,
      },
      {
        id: 'paymentStatus',
        header: '결제 상태',
        sortable: true,
        accessor: (row) => row.paymentStatus,
        cell: (row) => {
          const badge = PAYMENT_STATUS_BADGE[row.paymentStatus];
          return (
            <Tooltip content={badge.tooltip}>
              <Badge variant={badge.variant} tabIndex={0}>
                {badge.label}
              </Badge>
            </Tooltip>
          );
        },
      },
      {
        id: 'nextBillingDate',
        header: '다음 결제일',
        sortable: true,
        numeric: true,
        accessor: (row) => row.nextBillingDate,
        cell: (row) => row.nextBillingDate,
      },
    ],
    [],
  );

  return (
    <ProjectPanel
      bleed
      title="구독 및 청구"
      description="워크스페이스 요금제와 다음 결제 일정을 확인합니다."
      actions={
        <BillingFilterActions
          searchQuery={searchQuery}
          onSearchChange={handleSearchChange}
          dateRange={dateRange}
          onDateRangeChange={handleDateRangeChange}
        />
      }
    >
      {isInitialError ? (
        <EmptyState
          title="청구 내역을 불러오지 못했습니다."
          description={error ?? '잠시 후 다시 시도해 주세요.'}
          action={
            <Button variant="primary" size="sm" onClick={reload}>
              다시 시도
            </Button>
          }
        />
      ) : (
        <>
          {!canManageBilling && (
            <Alert variant="info" flush>
              읽기 전용 권한: 구독 요금제 변경은 관리자(Admin) 세션에서만 실행할 수 있습니다.
            </Alert>
          )}
          {error && (
            <Alert variant="danger" flush>
              {error}
            </Alert>
          )}
          <Tabs
            variant="underline"
            flush
            ariaLabel="결제 상태 필터"
            value={statusFilter}
            onValueChange={(next) => handleStatusChange(next as PaymentStatusFilter)}
            items={statusTabItems}
          />
          <BillingActiveFilters
            statusFilter={statusFilter}
            statusLabel={
              statusFilter !== 'all' ? PAYMENT_STATUS_BADGE[statusFilter].label : undefined
            }
            onClearStatus={() => handleStatusChange('all')}
            searchQuery={searchQuery}
            onClearSearch={() => handleSearchChange('')}
            dateRange={dateRange}
            onClearDateRange={() => handleDateRangeChange({ start: null, end: null })}
            onResetAll={resetAllFilters}
          />
          {loading ? (
            <BillingTableSkeleton />
          ) : (
            <Table
              borderless
              data={paginatedAccounts}
              columns={columns}
              getRowKey={(row) => row.accountId}
              emptyMessage={
                <EmptyState
                  compact
                  title="해당 상태의 청구 계정이 없습니다."
                  description="검색어·결제일 기간을 변경하거나 다른 결제 상태 탭을 선택해 확인하세요."
                  action={
                    hasFilters ? (
                      <Button variant="secondary" size="sm" onClick={resetAllFilters}>
                        필터 초기화
                      </Button>
                    ) : undefined
                  }
                />
              }
            />
          )}
          {!loading && accounts.length > 0 && (
            <Pagination
              flush
              page={safePage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              summary={`총 ${accounts.length}건 · ${safePage} / ${totalPages} 페이지`}
            />
          )}
        </>
      )}
      <BillingDetailDrawer
        account={detailAccount}
        open={Boolean(detailAccount)}
        onOpenChange={(next) => {
          if (!next) setDetailAccountId(null);
        }}
        updating={Boolean(detailAccount && updatingId === detailAccount.accountId)}
        readOnly={!canManageBilling}
        onChangePlan={handleChangePlan}
      />
    </ProjectPanel>
  );
}
