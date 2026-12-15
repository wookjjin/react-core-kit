'use client';

import { useCallback, useMemo, useRef } from 'react';
import type { HTMLAttributes, KeyboardEvent, TableHTMLAttributes, ThHTMLAttributes } from 'react';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { useControllableState } from '@headless/ui/shared/useControllableState';
import type {
  SortDirection,
  TableHeaderCheckboxState,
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

function defaultGetRowId<TData>(_row: TData, index: number): string {
  return String(index);
}

const EMPTY_STRING_ARRAY: string[] = [];

/** Headless Table hook providing controlled/uncontrolled sorting, multi-selection with Shift range, and column visibility. */
export function useTable<TData>({
  data,
  columns,
  initialSort = null,
  sortState: sortStateProp,
  defaultSort,
  onSortChange,
  getRowId = defaultGetRowId,
  selectable = false,
  selectedRowIds: selectedRowIdsProp,
  defaultSelectedRowIds,
  onSelectedRowIdsChange,
  isRowSelectable,
  hiddenColumnIds: hiddenColumnIdsProp,
  defaultHiddenColumnIds,
  onHiddenColumnIdsChange,
}: UseTableOptions<TData>): UseTableReturn<TData> {
  const [sortState, setSortState] = useControllableState<TableSortState | null>({
    prop: sortStateProp,
    defaultProp: defaultSort !== undefined ? defaultSort : initialSort,
    onChange: onSortChange,
  });

  const [selectedRowIdsRaw, setSelectedRowIds] = useControllableState<string[]>({
    prop: selectedRowIdsProp ? [...selectedRowIdsProp] : undefined,
    defaultProp: defaultSelectedRowIds ? [...defaultSelectedRowIds] : EMPTY_STRING_ARRAY,
    onChange: onSelectedRowIdsChange,
  });

  const [hiddenColumnIdsRaw, setHiddenColumnIds] = useControllableState<string[]>({
    prop: hiddenColumnIdsProp ? [...hiddenColumnIdsProp] : undefined,
    defaultProp: defaultHiddenColumnIds ? [...defaultHiddenColumnIds] : EMPTY_STRING_ARRAY,
    onChange: onHiddenColumnIdsChange,
  });

  const lastToggledRowIdRef = useRef<string | null>(null);

  const columnMap = useMemo(
    () => new Map(columns.map((column) => [column.id, column])),
    [columns],
  );

  const hiddenSet = useMemo(() => new Set(hiddenColumnIdsRaw), [hiddenColumnIdsRaw]);

  const visibleColumns = useMemo(
    () => columns.filter((column) => !hiddenSet.has(column.id)),
    [columns, hiddenSet],
  );

  const isColumnVisible = useCallback(
    (columnId: string) => !hiddenSet.has(columnId),
    [hiddenSet],
  );

  const toggleColumnVisibility = useCallback(
    (columnId: string) => {
      if (!columnMap.has(columnId)) return;
      setHiddenColumnIds((prev) =>
        prev.includes(columnId) ? prev.filter((id) => id !== columnId) : [...prev, columnId],
      );
    },
    [columnMap, setHiddenColumnIds],
  );

  const resetColumnVisibility = useCallback(() => {
    setHiddenColumnIds([]);
  }, [setHiddenColumnIds]);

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
    [columnMap, setSortState],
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

  const rowEntries = useMemo(
    () =>
      rows.map((row, index) => ({
        row,
        index,
        id: getRowId(row, index),
        selectable: isRowSelectable ? isRowSelectable(row) : true,
      })),
    [getRowId, isRowSelectable, rows],
  );

  const selectedSet = useMemo(() => new Set(selectedRowIdsRaw), [selectedRowIdsRaw]);

  const selectedRows = useMemo(
    () => rowEntries.filter((entry) => selectedSet.has(entry.id)).map((entry) => entry.row),
    [rowEntries, selectedSet],
  );

  const headerCheckboxState = useMemo<TableHeaderCheckboxState>(() => {
    const selectableEntries = rowEntries.filter((entry) => entry.selectable);
    if (selectableEntries.length === 0) return false;
    const selectedVisibleCount = selectableEntries.filter((entry) =>
      selectedSet.has(entry.id),
    ).length;
    if (selectedVisibleCount === 0) return false;
    if (selectedVisibleCount === selectableEntries.length) return true;
    return 'indeterminate';
  }, [rowEntries, selectedSet]);

  const isRowSelected = useCallback(
    (rowId: string) => selectedSet.has(rowId),
    [selectedSet],
  );

  const toggleRow = useCallback(
    (rowId: string, options?: { shiftKey?: boolean }) => {
      const targetIndex = rowEntries.findIndex((entry) => entry.id === rowId);
      if (targetIndex === -1) return;
      const targetEntry = rowEntries[targetIndex];
      if (!targetEntry || !targetEntry.selectable) return;

      const anchorId = lastToggledRowIdRef.current;
      const anchorIndex =
        options?.shiftKey && anchorId !== null
          ? rowEntries.findIndex((entry) => entry.id === anchorId)
          : -1;

      if (anchorIndex !== -1) {
        const shouldSelect = !selectedSet.has(rowId);
        const start = Math.min(anchorIndex, targetIndex);
        const end = Math.max(anchorIndex, targetIndex);
        const rangeIds = rowEntries
          .slice(start, end + 1)
          .filter((entry) => entry.selectable)
          .map((entry) => entry.id);

        setSelectedRowIds((prev) => {
          const nextSet = new Set(prev);
          for (const id of rangeIds) {
            if (shouldSelect) {
              nextSet.add(id);
            } else {
              nextSet.delete(id);
            }
          }
          return Array.from(nextSet);
        });
      } else {
        setSelectedRowIds((prev) =>
          prev.includes(rowId) ? prev.filter((id) => id !== rowId) : [...prev, rowId],
        );
      }

      lastToggledRowIdRef.current = rowId;
    },
    [rowEntries, selectedSet, setSelectedRowIds],
  );

  const toggleAllRows = useCallback(() => {
    const selectableIds = rowEntries
      .filter((entry) => entry.selectable)
      .map((entry) => entry.id);
    if (selectableIds.length === 0) return;

    const allSelected = selectableIds.every((id) => selectedSet.has(id));
    setSelectedRowIds((prev) => {
      if (allSelected) {
        const dropSet = new Set(selectableIds);
        return prev.filter((id) => !dropSet.has(id));
      }
      const nextSet = new Set(prev);
      for (const id of selectableIds) {
        nextSet.add(id);
      }
      return Array.from(nextSet);
    });
  }, [rowEntries, selectedSet, setSelectedRowIds]);

  const clearSelection = useCallback(() => {
    lastToggledRowIdRef.current = null;
    setSelectedRowIds([]);
  }, [setSelectedRowIds]);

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

  const getRowProps = useCallback(
    (row: TData, index: number, userProps: HTMLAttributes<HTMLTableRowElement> = {}) => {
      const rowId = getRowId(row, index);
      const selected = selectable && selectedSet.has(rowId);

      return {
        ...userProps,
        'aria-selected': selectable ? selected : userProps['aria-selected'],
        'data-selected': selected ? ('' as const) : undefined,
      };
    },
    [getRowId, selectable, selectedSet],
  );

  return {
    rows,
    sortState,
    toggleSort,
    visibleColumns,
    hiddenColumnIds: hiddenColumnIdsRaw,
    isColumnVisible,
    toggleColumnVisibility,
    resetColumnVisibility,
    selectedRowIds: selectedRowIdsRaw,
    selectedRows,
    selectedCount: selectedRowIdsRaw.length,
    headerCheckboxState,
    isRowSelected,
    toggleRow,
    toggleAllRows,
    clearSelection,
    getTableProps,
    getHeaderCellProps,
    getRowProps,
  };
}
