'use client';

import type { HTMLAttributes } from 'react';
import { Slot } from '@headless/ui/shared/Slot';
import type {
  TableCellProps,
  TableHeadProps,
  TableRootProps,
  TableRowProps,
  TableSectionProps,
} from './table.types';

function TableRoot({ asChild = false, children, ...props }: TableRootProps) {
  const tableProps = { role: 'table' as const, ...props };
  if (asChild) {
    return <Slot {...(tableProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }
  return <table {...tableProps}>{children}</table>;
}

function TableHeader({ asChild = false, children, ...props }: TableSectionProps) {
  if (asChild) {
    return <Slot {...props}>{children}</Slot>;
  }
  return <thead {...props}>{children}</thead>;
}

function TableBody({ asChild = false, children, ...props }: TableSectionProps) {
  if (asChild) {
    return <Slot {...props}>{children}</Slot>;
  }
  return <tbody {...props}>{children}</tbody>;
}

function TableRow({ asChild = false, children, ...props }: TableRowProps) {
  if (asChild) {
    return <Slot {...props}>{children}</Slot>;
  }
  return <tr {...props}>{children}</tr>;
}

function TableHead({
  sortDirection = 'none',
  asChild = false,
  children,
  ...props
}: TableHeadProps) {
  const headProps = {
    scope: 'col' as const,
    'data-sort': sortDirection,
    ...props,
  };
  if (asChild) {
    return <Slot {...(headProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }
  return <th {...headProps}>{children}</th>;
}

function TableCell({ asChild = false, children, ...props }: TableCellProps) {
  if (asChild) {
    return <Slot {...(props as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }
  return <td {...props}>{children}</td>;
}

/** Unstyled Compound Table primitives with semantic ARIA roles and sort data attributes. */
export const Table = {
  Root: TableRoot,
  Header: TableHeader,
  Body: TableBody,
  Row: TableRow,
  Head: TableHead,
  Cell: TableCell,
};
