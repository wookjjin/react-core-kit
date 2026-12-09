'use client';

import type { ReactNode } from 'react';
import {
  Table as HeadlessTable,
  useTable,
  type HeadlessTableColumn,
  type TableSortState,
} from '@repo/headless/ui/table';
import { ArrowDownIcon, ArrowUpIcon, ChevronsUpDownIcon } from '@core/ui/_icons/Icons';
import styles from './Table.module.css';

export interface CoreTableColumn<TData> extends HeadlessTableColumn<TData> {
  header: string;
  numeric?: boolean;
  cell: (row: TData) => ReactNode;
}

export interface TableProps<TData> {
  data: ReadonlyArray<TData>;
  columns: ReadonlyArray<CoreTableColumn<TData>>;
  getRowKey: (row: TData) => string;
  initialSort?: TableSortState | null;
  emptyMessage?: ReactNode;
  borderless?: boolean;
}

/** Default styled sortable Table built on @repo/headless/ui/table useTable and primitives. */
export function Table<TData>({
  data,
  columns,
  getRowKey,
  initialSort = null,
  emptyMessage = '데이터가 없습니다.',
  borderless = false,
}: TableProps<TData>) {
  const { rows, sortState, getTableProps, getHeaderCellProps } = useTable({
    data,
    columns,
    initialSort,
  });

  const wrapperClass = [styles.wrapper, borderless ? styles.borderless : '']
    .filter(Boolean)
    .join(' ');

  return (
    <div className={wrapperClass}>
      <HeadlessTable.Root {...getTableProps({ className: styles.table })}>
        <HeadlessTable.Header>
          <HeadlessTable.Row className={styles.headRow}>
            {columns.map((column) => {
              const headerProps = getHeaderCellProps(column.id);
              const isActive = sortState?.key === column.id;
              const thClass = [styles.th, column.sortable ? styles.thSortable : '']
                .filter(Boolean)
                .join(' ');
              const sortClass = [
                styles.sortIndicator,
                isActive ? styles.sortIndicatorActive : '',
              ]
                .filter(Boolean)
                .join(' ');

              return (
                <HeadlessTable.Head
                  key={column.id}
                  sortDirection={headerProps['data-sort']}
                  {...headerProps}
                  className={thClass}
                >
                  <span className={styles.thContent}>
                    <span>{column.header}</span>
                    {column.sortable && (
                      <span className={sortClass} aria-hidden="true">
                        {isActive ? (
                          sortState.direction === 'asc' ? (
                            <ArrowUpIcon />
                          ) : (
                            <ArrowDownIcon />
                          )
                        ) : (
                          <ChevronsUpDownIcon />
                        )}
                      </span>
                    )}
                  </span>
                </HeadlessTable.Head>
              );
            })}
          </HeadlessTable.Row>
        </HeadlessTable.Header>
        <HeadlessTable.Body>
          {rows.length === 0 ? (
            <HeadlessTable.Row>
              <HeadlessTable.Cell colSpan={columns.length} className={styles.empty}>
                {emptyMessage}
              </HeadlessTable.Cell>
            </HeadlessTable.Row>
          ) : (
            rows.map((row) => (
              <HeadlessTable.Row key={getRowKey(row)} className={styles.row}>
                {columns.map((column) => {
                  const tdClass = [styles.td, column.numeric ? styles.tdNumeric : '']
                    .filter(Boolean)
                    .join(' ');
                  return (
                    <HeadlessTable.Cell key={column.id} className={tdClass}>
                      {column.cell(row)}
                    </HeadlessTable.Cell>
                  );
                })}
              </HeadlessTable.Row>
            ))
          )}
        </HeadlessTable.Body>
      </HeadlessTable.Root>
    </div>
  );
}
