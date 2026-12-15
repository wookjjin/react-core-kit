'use client';

import { useRef } from 'react';
import type { ReactNode } from 'react';
import { useVirtualList } from '@repo/headless/ui/shared';
import {
  Table as HeadlessTable,
  useTable,
  type HeadlessTableColumn,
  type TableSortState,
} from '@repo/headless/ui/table';
import { Checkbox } from '@core/ui/checkbox';
import { ArrowDownIcon, ArrowUpIcon, ChevronsUpDownIcon } from '@core/ui/_icons/Icons';
import styles from './Table.module.css';

export type { TableSortState };

export interface TableVirtualizedOptions {
  maxHeight: number;
  rowHeight?: number;
  overscan?: number;
}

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
  sortState?: TableSortState | null;
  onSortChange?: (next: TableSortState | null) => void;
  selectable?: boolean;
  selectedRowIds?: ReadonlyArray<string>;
  defaultSelectedRowIds?: ReadonlyArray<string>;
  onSelectedRowIdsChange?: (ids: string[]) => void;
  isRowSelectable?: (row: TData) => boolean;
  selectAllLabel?: string;
  getRowSelectLabel?: (row: TData) => string;
  hiddenColumnIds?: ReadonlyArray<string>;
  defaultHiddenColumnIds?: ReadonlyArray<string>;
  onHiddenColumnIdsChange?: (ids: string[]) => void;
  virtualized?: TableVirtualizedOptions;
  emptyMessage?: ReactNode;
  borderless?: boolean;
}

/** Default styled Table supporting sorting, multi-row selection (Shift range), column visibility, and opt-in virtualization. */
export function Table<TData>({
  data,
  columns,
  getRowKey,
  initialSort = null,
  sortState: sortStateProp,
  onSortChange,
  selectable = false,
  selectedRowIds: selectedRowIdsProp,
  defaultSelectedRowIds,
  onSelectedRowIdsChange,
  isRowSelectable,
  selectAllLabel = '전체 선택',
  getRowSelectLabel,
  hiddenColumnIds: hiddenColumnIdsProp,
  defaultHiddenColumnIds,
  onHiddenColumnIdsChange,
  virtualized,
  emptyMessage = '데이터가 없습니다.',
  borderless = false,
}: TableProps<TData>) {
  const scrollElementRef = useRef<HTMLDivElement | null>(null);
  const shiftPressedRef = useRef(false);

  const {
    rows,
    sortState,
    visibleColumns,
    headerCheckboxState,
    isRowSelected,
    toggleRow,
    toggleAllRows,
    getTableProps,
    getHeaderCellProps,
    getRowProps,
  } = useTable({
    data,
    columns,
    initialSort,
    sortState: sortStateProp,
    onSortChange,
    getRowId: (row) => getRowKey(row),
    selectable,
    selectedRowIds: selectedRowIdsProp,
    defaultSelectedRowIds,
    onSelectedRowIdsChange,
    isRowSelectable,
    hiddenColumnIds: hiddenColumnIdsProp,
    defaultHiddenColumnIds,
    onHiddenColumnIdsChange,
  });

  const resolvedVisibleColumns = visibleColumns as ReadonlyArray<CoreTableColumn<TData>>;
  const totalColumnCount = Math.max(1, resolvedVisibleColumns.length + (selectable ? 1 : 0));

  const rowHeight = virtualized?.rowHeight ?? 44;
  const virtual = useVirtualList({
    count: virtualized ? rows.length : 0,
    itemHeight: rowHeight,
    overscan: virtualized?.overscan ?? 4,
    scrollElementRef,
    fallbackViewportHeight: virtualized?.maxHeight ?? 400,
  });

  const wrapperClass = [
    styles.wrapper,
    borderless ? styles.borderless : '',
    virtualized ? styles.wrapperVirtualized : '',
  ]
    .filter(Boolean)
    .join(' ');

  const renderDataRow = (row: TData, rowIndex: number, ariaRowIndex?: number) => {
    const rowKey = getRowKey(row);
    const rowSelectable = isRowSelectable ? isRowSelectable(row) : true;
    const rowProps = getRowProps(row, rowIndex, {
      className: styles.row,
    });
    const rowSelectLabel = getRowSelectLabel ? getRowSelectLabel(row) : `${rowKey} 선택`;

    return (
      <HeadlessTable.Row
        key={rowKey}
        {...rowProps}
        aria-rowindex={ariaRowIndex}
      >
        {selectable ? (
          <HeadlessTable.Cell className={[styles.td, styles.selectCell].join(' ')}>
            <Checkbox
              ariaLabel={rowSelectLabel}
              checked={isRowSelected(rowKey)}
              disabled={!rowSelectable}
              onClick={(event) => {
                shiftPressedRef.current = event.shiftKey;
              }}
              onCheckedChange={() => {
                const shiftKey = shiftPressedRef.current;
                shiftPressedRef.current = false;
                toggleRow(rowKey, { shiftKey });
              }}
            />
          </HeadlessTable.Cell>
        ) : null}
        {resolvedVisibleColumns.map((column) => {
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
    );
  };

  return (
    <div
      ref={virtualized ? scrollElementRef : undefined}
      className={wrapperClass}
      style={virtualized ? { maxHeight: virtualized.maxHeight } : undefined}
    >
      <HeadlessTable.Root
        {...getTableProps({
          className: styles.table,
          ...(virtualized ? { 'aria-rowcount': rows.length + 1 } : {}),
        })}
      >
        <HeadlessTable.Header className={virtualized ? styles.headSticky : undefined}>
          <HeadlessTable.Row className={styles.headRow}>
            {selectable ? (
              <HeadlessTable.Head className={[styles.th, styles.selectCell].join(' ')}>
                <Checkbox
                  ariaLabel={selectAllLabel}
                  checked={headerCheckboxState}
                  disabled={rows.length === 0}
                  onCheckedChange={() => {
                    toggleAllRows();
                  }}
                />
              </HeadlessTable.Head>
            ) : null}
            {resolvedVisibleColumns.map((column) => {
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
              <HeadlessTable.Cell colSpan={totalColumnCount} className={styles.empty}>
                {emptyMessage}
              </HeadlessTable.Cell>
            </HeadlessTable.Row>
          ) : virtualized ? (
            <>
              {virtual.paddingStart > 0 ? (
                <tr aria-hidden="true" className={styles.spacerRow}>
                  <td
                    colSpan={totalColumnCount}
                    className={styles.spacerCell}
                    style={{ height: virtual.paddingStart }}
                  />
                </tr>
              ) : null}
              {virtual.virtualItems.map((item) => {
                const row = rows[item.index];
                if (!row) return null;
                return renderDataRow(row, item.index, item.index + 2);
              })}
              {virtual.paddingEnd > 0 ? (
                <tr aria-hidden="true" className={styles.spacerRow}>
                  <td
                    colSpan={totalColumnCount}
                    className={styles.spacerCell}
                    style={{ height: virtual.paddingEnd }}
                  />
                </tr>
              ) : null}
            </>
          ) : (
            rows.map((row, index) => renderDataRow(row, index))
          )}
        </HeadlessTable.Body>
      </HeadlessTable.Root>
    </div>
  );
}
