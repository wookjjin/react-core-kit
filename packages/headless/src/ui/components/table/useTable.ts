'use client';

import { useCallback, useMemo, useState } from 'react';
import type { KeyboardEvent, TableHTMLAttributes, ThHTMLAttributes } from 'react';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import type {
  SortDirection,
  TableSortState,
  UseTableOptions,
  UseTableReturn,
} from './table.types';

function defaultCompare(
  aVal: string | number | boolean | null | undefined,
  bVal: string | number | boolean | null | undefined,
): number {
  if (aVal === bVal) return 0;
  if (aVal === null || aVal === undefined) return 1;
  if (bVal === null || bVal === undefined) return -1;
  if (typeof aVal === 'number' && typeof bVal === 'number') {
    return aVal - bVal;
  }
  return String(aVal).localeCompare(String(bVal));
}

/** Headless Table hook providing column sorting state and ARIA header prop getters. */
export function useTable<TData>({
  data,
  columns,
  initialSort = null,
}: UseTableOptions<TData>): UseTableReturn<TData> {
  const [sortState, setSortState] = useState<TableSortState | null>(initialSort);

  const columnMap = useMemo(
    () => new Map(columns.map((column) => [column.id, column])),
    [columns],
  );

  const toggleSort = useCallback(
    (columnId: string) => {
      const column = columnMap.get(columnId);
      if (!column?.sortable) return;

      setSortState((prev) => {
        if (!prev || prev.key !== columnId) {
          return { key: columnId, direction: 'asc' };
        }
        if (prev.direction === 'asc') {
          return { key: columnId, direction: 'desc' };
        }
        return null;
      });
    },
    [columnMap],
  );

  const rows = useMemo(() => {
    if (!sortState) return data;
    const column = columnMap.get(sortState.key);
    if (!column || !column.sortable) return data;

    const multiplier = sortState.direction === 'asc' ? 1 : -1;
    return [...data].sort((a, b) => {
      if (column.sortFn) {
        return column.sortFn(a, b) * multiplier;
      }
      if (column.accessor) {
        return defaultCompare(column.accessor(a), column.accessor(b)) * multiplier;
      }
      return 0;
    });
  }, [columnMap, data, sortState]);

  const getTableProps = useCallback(
    (userProps: TableHTMLAttributes<HTMLTableElement> = {}) => ({
      ...userProps,
      role: 'table' as const,
    }),
    [],
  );

  const getHeaderCellProps = useCallback(
    (columnId: string, userProps: ThHTMLAttributes<HTMLTableCellElement> = {}) => {
      const column = columnMap.get(columnId);
      const isSortable = Boolean(column?.sortable);
      const activeDirection: SortDirection | 'none' =
        sortState && sortState.key === columnId ? sortState.direction : 'none';

      const ariaSort: 'ascending' | 'descending' | 'none' | undefined = !isSortable
        ? undefined
        : activeDirection === 'asc'
          ? 'ascending'
          : activeDirection === 'desc'
            ? 'descending'
            : 'none';

      return {
        ...userProps,
        scope: userProps.scope ?? ('col' as const),
        'aria-sort': ariaSort,
        'data-sort': activeDirection,
        tabIndex: isSortable ? (userProps.tabIndex ?? 0) : userProps.tabIndex,
        onClick: composeEventHandlers(userProps.onClick, () => {
          if (isSortable) {
            toggleSort(columnId);
          }
        }),
        onKeyDown: composeEventHandlers(
          userProps.onKeyDown,
          (event: KeyboardEvent<HTMLTableCellElement>) => {
            if (isSortable && (event.key === 'Enter' || event.key === ' ')) {
              event.preventDefault();
              toggleSort(columnId);
            }
          },
        ),
      };
    },
    [columnMap, sortState, toggleSort],
  );

  return {
    rows,
    sortState,
    toggleSort,
    getTableProps,
    getHeaderCellProps,
  };
}
