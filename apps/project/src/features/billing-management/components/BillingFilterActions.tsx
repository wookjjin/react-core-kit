'use client';

import {
  Button,
  DateRangePicker,
  SearchInput,
  Separator,
  Tag,
  type DateRange,
} from '@repo/core/ui';
import type { PaymentStatusFilter } from '@/features/billing-management/model/billing.types';
import styles from './BillingFilterActions.module.css';

export interface BillingFilterActionsProps {
  searchQuery: string;
  onSearchChange: (next: string) => void;
  dateRange: DateRange;
  onDateRangeChange: (next: DateRange) => void;
}

/** Toolbar filter controls combining DateRangePicker, vertical Separator, and SearchInput. */
export function BillingFilterActions({
  searchQuery,
  onSearchChange,
  dateRange,
  onDateRangeChange,
}: BillingFilterActionsProps) {
  return (
    <div className={styles.actions}>
      <div className={styles.dateWrap}>
        <DateRangePicker
          ariaLabel="다음 결제일 기간 필터"
          placeholder="결제일 기간"
          clearLabel="기간 초기화"
          value={dateRange}
          onValueChange={onDateRangeChange}
        />
      </div>
      <div className={styles.dividerWrap}>
        <Separator orientation="vertical" decorative />
      </div>
      <div className={styles.searchWrap}>
        <SearchInput
          name="billingSearch"
          aria-label="청구 계정 검색"
          placeholder="소유자·요금제 검색"
          clearLabel="검색어 지우기"
          value={searchQuery}
          onValueChange={onSearchChange}
        />
      </div>
    </div>
  );
}

export interface BillingActiveFiltersProps {
  statusFilter?: PaymentStatusFilter;
  statusLabel?: string;
  onClearStatus?: () => void;
  searchQuery: string;
  onClearSearch: () => void;
  dateRange: DateRange;
  onClearDateRange: () => void;
  onResetAll: () => void;
}

/** Displays removable active filter chips for billing status, search, and date range filters. */
export function BillingActiveFilters({
  statusFilter,
  statusLabel,
  onClearStatus,
  searchQuery,
  onClearSearch,
  dateRange,
  onClearDateRange,
  onResetAll,
}: BillingActiveFiltersProps) {
  const trimmedSearch = searchQuery.trim();
  const hasDate = Boolean(dateRange.start || dateRange.end);
  const hasStatus = Boolean(statusFilter && statusFilter !== 'all' && statusLabel && onClearStatus);
  if (!hasStatus && !trimmedSearch && !hasDate) {
    return null;
  }

  const dateText = dateRange.start
    ? dateRange.end
      ? `${dateRange.start} ~ ${dateRange.end}`
      : `${dateRange.start} ~`
    : '';
  const activeCount = (hasStatus ? 1 : 0) + (trimmedSearch ? 1 : 0) + (hasDate ? 1 : 0);

  return (
    <div className={styles.activeFilters} aria-label="청구 활성 필터">
      {hasStatus && statusLabel && onClearStatus ? (
        <Tag label="결제 상태" variant="primary" onRemove={onClearStatus}>
          {statusLabel}
        </Tag>
      ) : null}
      {hasDate && dateText ? (
        <Tag label="결제일" variant="primary" onRemove={onClearDateRange}>
          {dateText}
        </Tag>
      ) : null}
      {trimmedSearch ? (
        <Tag label="검색" variant="neutral" onRemove={onClearSearch}>
          {trimmedSearch}
        </Tag>
      ) : null}
      {activeCount >= 2 ? (
        <Button variant="ghost" size="sm" onClick={onResetAll}>
          전체 초기화
        </Button>
      ) : null}
    </div>
  );
}
