'use client';

import { useCallback, useMemo } from 'react';
import type { ButtonHTMLAttributes } from 'react';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { useControllableState } from '@headless/ui/shared/useControllableState';
import type {
  PaginationItem,
  UsePaginationOptions,
  UsePaginationReturn,
} from './pagination.types';

function createRange(start: number, end: number): number[] {
  if (end < start) return [];
  const length = end - start + 1;
  return Array.from({ length }, (_, index) => start + index);
}

/** Computes visible page buttons and start/end ellipses without redundant 1-page gaps. */
export function buildPaginationRange(params: {
  page: number;
  totalPages: number;
  siblingCount?: number;
  boundaryCount?: number;
}): PaginationItem[] {
  const safeTotal = Math.max(1, Math.floor(params.totalPages));
  const safePage = Math.min(Math.max(1, Math.floor(params.page)), safeTotal);
  const siblingCount = Math.max(0, params.siblingCount ?? 1);
  const boundaryCount = Math.max(0, params.boundaryCount ?? 1);

  const startPages = createRange(1, Math.min(boundaryCount, safeTotal));
  const endPages = createRange(
    Math.max(safeTotal - boundaryCount + 1, boundaryCount + 1),
    safeTotal,
  );

  const siblingsStart = Math.max(
    Math.min(safePage - siblingCount, safeTotal - boundaryCount - siblingCount * 2 - 1),
    boundaryCount + 2,
  );
  const siblingsEnd = Math.min(
    Math.max(safePage + siblingCount, boundaryCount + siblingCount * 2 + 2),
    endPages.length > 0 ? (endPages[0] ?? safeTotal) - 2 : safeTotal - 1,
  );

  const pageNumbers: Array<number | 'start-ellipsis' | 'end-ellipsis'> = [...startPages];

  if (siblingsStart > boundaryCount + 2) {
    pageNumbers.push('start-ellipsis');
  } else if (boundaryCount + 1 < safeTotal - boundaryCount) {
    pageNumbers.push(boundaryCount + 1);
  }

  pageNumbers.push(...createRange(siblingsStart, siblingsEnd));

  if (siblingsEnd < safeTotal - boundaryCount - 1) {
    pageNumbers.push('end-ellipsis');
  } else if (safeTotal - boundaryCount > boundaryCount) {
    pageNumbers.push(safeTotal - boundaryCount);
  }

  pageNumbers.push(...endPages);

  const seenPages = new Set<number>();
  const items: PaginationItem[] = [];

  for (const entry of pageNumbers) {
    if (entry === 'start-ellipsis' || entry === 'end-ellipsis') {
      items.push({ type: 'ellipsis', key: entry });
      continue;
    }
    if (entry < 1 || entry > safeTotal || seenPages.has(entry)) {
      continue;
    }
    seenPages.add(entry);
    items.push({ type: 'page', page: entry, isCurrent: entry === safePage });
  }

  return items;
}

/** Manages clamped page state, boundary flags, ellipsis ranges, and button prop getters. */
export function usePagination({
  page: pageProp,
  defaultPage = 1,
  onPageChange,
  totalPages: rawTotalPages,
  siblingCount = 1,
  boundaryCount = 1,
}: UsePaginationOptions): UsePaginationReturn {
  const totalPages = Math.max(1, Math.floor(rawTotalPages));

  const [rawPage, setRawPage] = useControllableState<number>({
    prop: pageProp,
    defaultProp: defaultPage,
    onChange: onPageChange,
  });

  const page = Math.min(Math.max(1, Math.floor(rawPage)), totalPages);
  const canPrev = page > 1;
  const canNext = page < totalPages;

  const goToPage = useCallback(
    (targetPage: number) => {
      const clamped = Math.min(Math.max(1, Math.floor(targetPage)), totalPages);
      setRawPage(clamped);
    },
    [setRawPage, totalPages],
  );

  const prevPage = useCallback(() => {
    if (canPrev) {
      goToPage(page - 1);
    }
  }, [canPrev, goToPage, page]);

  const nextPage = useCallback(() => {
    if (canNext) {
      goToPage(page + 1);
    }
  }, [canNext, goToPage, page]);

  const items = useMemo(
    () =>
      buildPaginationRange({
        page,
        totalPages,
        siblingCount,
        boundaryCount,
      }),
    [boundaryCount, page, siblingCount, totalPages],
  );

  const getPageButtonProps = useCallback(
    (targetPage: number, props?: ButtonHTMLAttributes<HTMLButtonElement>) => {
      const isCurrent = targetPage === page;
      return {
        ...props,
        type: 'button' as const,
        'aria-current': isCurrent ? ('page' as const) : undefined,
        'data-active': isCurrent ? ('' as const) : undefined,
        onClick: composeEventHandlers(props?.onClick, () => {
          goToPage(targetPage);
        }),
      };
    },
    [goToPage, page],
  );

  const getPrevButtonProps = useCallback(
    (props?: ButtonHTMLAttributes<HTMLButtonElement>) => ({
      ...props,
      type: 'button' as const,
      disabled: !canPrev || Boolean(props?.disabled),
      onClick: composeEventHandlers(props?.onClick, () => {
        prevPage();
      }),
    }),
    [canPrev, prevPage],
  );

  const getNextButtonProps = useCallback(
    (props?: ButtonHTMLAttributes<HTMLButtonElement>) => ({
      ...props,
      type: 'button' as const,
      disabled: !canNext || Boolean(props?.disabled),
      onClick: composeEventHandlers(props?.onClick, () => {
        nextPage();
      }),
    }),
    [canNext, nextPage],
  );

  return {
    page,
    totalPages,
    items,
    canPrev,
    canNext,
    goToPage,
    prevPage,
    nextPage,
    getPageButtonProps,
    getPrevButtonProps,
    getNextButtonProps,
  };
}
