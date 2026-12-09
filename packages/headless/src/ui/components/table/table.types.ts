'use client';

import type {
  HTMLAttributes,
  TableHTMLAttributes,
  TdHTMLAttributes,
  ThHTMLAttributes,
} from 'react';

export type SortDirection = 'asc' | 'desc';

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
}

export interface UseTableReturn<TData> {
  rows: ReadonlyArray<TData>;
  sortState: TableSortState | null;
  toggleSort: (columnId: string) => void;
  getTableProps: (
    props?: TableHTMLAttributes<HTMLTableElement>,
  ) => TableHTMLAttributes<HTMLTableElement>;
  getHeaderCellProps: (
    columnId: string,
    props?: ThHTMLAttributes<HTMLTableCellElement>,
  ) => ThHTMLAttributes<HTMLTableCellElement> & {
    'data-sort': 'asc' | 'desc' | 'none';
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
