'use client';

import type {
  HTMLAttributes,
  TableHTMLAttributes,
  TdHTMLAttributes,
  ThHTMLAttributes,
} from 'react';

export type SortDirection = 'asc' | 'desc';
export type TableHeaderCheckboxState = boolean | 'indeterminate';

export interface TableSortState {
  key: string;
  direction: SortDirection;
}

export interface HeadlessTableColumn<TData> {
  id: string;
  sortable?: boolean;
  accessor?: (row: TData) => string | number | boolean | null | undefined;
  sortFn?: (a: TData, b: TData) => number;
}

export interface UseTableOptions<TData> {
  data: ReadonlyArray<TData>;
  columns: ReadonlyArray<HeadlessTableColumn<TData>>;
  initialSort?: TableSortState | null;
  sortState?: TableSortState | null;
  defaultSort?: TableSortState | null;
  onSortChange?: (next: TableSortState | null) => void;
  getRowId?: (row: TData, index: number) => string;
  selectable?: boolean;
  selectedRowIds?: ReadonlyArray<string>;
  defaultSelectedRowIds?: ReadonlyArray<string>;
  onSelectedRowIdsChange?: (ids: string[]) => void;
  isRowSelectable?: (row: TData) => boolean;
  hiddenColumnIds?: ReadonlyArray<string>;
  defaultHiddenColumnIds?: ReadonlyArray<string>;
  onHiddenColumnIdsChange?: (ids: string[]) => void;
}

export interface UseTableReturn<TData> {
  rows: ReadonlyArray<TData>;
  sortState: TableSortState | null;
  toggleSort: (columnId: string) => void;
  visibleColumns: ReadonlyArray<HeadlessTableColumn<TData>>;
  hiddenColumnIds: ReadonlyArray<string>;
  isColumnVisible: (columnId: string) => boolean;
  toggleColumnVisibility: (columnId: string) => void;
  resetColumnVisibility: () => void;
  selectedRowIds: ReadonlyArray<string>;
  selectedRows: ReadonlyArray<TData>;
  selectedCount: number;
  headerCheckboxState: TableHeaderCheckboxState;
  isRowSelected: (rowId: string) => boolean;
  toggleRow: (rowId: string, options?: { shiftKey?: boolean }) => void;
  toggleAllRows: () => void;
  clearSelection: () => void;
  getTableProps: (
    props?: TableHTMLAttributes<HTMLTableElement>,
  ) => TableHTMLAttributes<HTMLTableElement>;
  getHeaderCellProps: (
    columnId: string,
    props?: ThHTMLAttributes<HTMLTableCellElement>,
  ) => ThHTMLAttributes<HTMLTableCellElement> & {
    'data-sort': 'asc' | 'desc' | 'none';
  };
  getRowProps: (
    row: TData,
    index: number,
    props?: HTMLAttributes<HTMLTableRowElement>,
  ) => HTMLAttributes<HTMLTableRowElement> & {
    'data-selected'?: '';
  };
}

export interface TableRootProps extends TableHTMLAttributes<HTMLTableElement> {
  asChild?: boolean;
}

export interface TableSectionProps extends HTMLAttributes<HTMLTableSectionElement> {
  asChild?: boolean;
}

export interface TableRowProps extends HTMLAttributes<HTMLTableRowElement> {
  asChild?: boolean;
}

export interface TableHeadProps extends ThHTMLAttributes<HTMLTableCellElement> {
  sortDirection?: SortDirection | 'none';
  asChild?: boolean;
}

export interface TableCellProps extends TdHTMLAttributes<HTMLTableCellElement> {
  asChild?: boolean;
}
