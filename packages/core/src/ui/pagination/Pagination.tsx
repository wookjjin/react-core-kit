'use client';

import type { ReactNode } from 'react';
import { usePagination } from '@repo/headless/ui/pagination';
import { ChevronLeftIcon, ChevronRightIcon } from '@core/ui/_icons/Icons';
import styles from './Pagination.module.css';

export interface PaginationProps {
  page?: number;
  defaultPage?: number;
  totalPages: number;
  onPageChange?: (page: number) => void;
  siblingCount?: number;
  boundaryCount?: number;
  summary?: ReactNode;
  flush?: boolean;
  ariaLabel?: string;
  className?: string;
}

/** Styled Pagination bar built on @repo/headless/ui/pagination with tabular numbers and flush mode. */
export function Pagination({
  page,
  defaultPage,
  totalPages,
  onPageChange,
  siblingCount = 1,
  boundaryCount = 1,
  summary,
  flush = false,
  ariaLabel = '페이지 내비게이션',
  className,
}: PaginationProps) {
  const { items, getPageButtonProps, getPrevButtonProps, getNextButtonProps } = usePagination({
    page,
    defaultPage,
    totalPages,
    onPageChange,
    siblingCount,
    boundaryCount,
  });

  const navClass = [styles.nav, className].filter(Boolean).join(' ');

  return (
    <nav aria-label={ariaLabel} className={navClass} data-flush={flush ? '' : undefined}>
      {summary !== undefined && <div className={styles.summary}>{summary}</div>}
      <div className={styles.controls}>
        <button {...getPrevButtonProps({ className: styles.navBtn, 'aria-label': '이전 페이지' })}>
          <ChevronLeftIcon />
        </button>

        {items.map((item) =>
          item.type === 'page' ? (
            <button
              key={item.page}
              {...getPageButtonProps(item.page, {
                className: styles.pageBtn,
                'aria-label': `${item.page} 페이지`,
              })}
            >
              {item.page}
            </button>
          ) : (
            <span key={item.key} className={styles.ellipsis} aria-hidden="true">
              …
            </span>
          ),
        )}

        <button {...getNextButtonProps({ className: styles.navBtn, 'aria-label': '다음 페이지' })}>
          <ChevronRightIcon />
        </button>
      </div>
    </nav>
  );
}
