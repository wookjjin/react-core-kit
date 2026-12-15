'use client';

import { useState } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Table } from './Table';
import type { HeadlessTableColumn, TableSortState } from './table.types';
import { useTable } from './useTable';

interface SampleRow {
  id: string;
  name: string;
  score: number;
}

const ROWS: SampleRow[] = [
  { id: '1', name: 'Charlie', score: 20 },
  { id: '2', name: 'Alice', score: 30 },
  { id: '3', name: 'Bob', score: 10 },
];

const COLUMNS: HeadlessTableColumn<SampleRow>[] = [
  { id: 'name', sortable: true, accessor: (row) => row.name },
  { id: 'score', sortable: false, accessor: (row) => row.score },
];

function SampleTable() {
  const { rows, getTableProps, getHeaderCellProps } = useTable({
    data: ROWS,
    columns: COLUMNS,
  });

  return (
    <Table.Root {...getTableProps()}>
      <Table.Header>
        <Table.Row>
          <Table.Head {...getHeaderCellProps('name')}>Name</Table.Head>
          <Table.Head {...getHeaderCellProps('score')}>Score</Table.Head>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {rows.map((row) => (
          <Table.Row key={row.id} data-testid="data-row">
            <Table.Cell>{row.name}</Table.Cell>
            <Table.Cell>{row.score}</Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table.Root>
  );
}

describe('headless/ui/table', () => {
  afterEach(() => {
    cleanup();
  });

  it('cycles sort state asc -> desc -> none on click and keyboard Enter/Space', async () => {
    const user = userEvent.setup();
    render(<SampleTable />);

    const nameHeader = screen.getByRole('columnheader', { name: 'Name' });
    const scoreHeader = screen.getByRole('columnheader', { name: 'Score' });

    expect(nameHeader).toHaveAttribute('aria-sort', 'none');
    expect(nameHeader).toHaveAttribute('data-sort', 'none');
    expect(scoreHeader).not.toHaveAttribute('aria-sort');

    const getOrder = () =>
      screen.getAllByTestId('data-row').map((row) => row.firstElementChild?.textContent);

    expect(getOrder()).toEqual(['Charlie', 'Alice', 'Bob']);

    await user.click(nameHeader);
    expect(nameHeader).toHaveAttribute('aria-sort', 'ascending');
    expect(nameHeader).toHaveAttribute('data-sort', 'asc');
    expect(getOrder()).toEqual(['Alice', 'Bob', 'Charlie']);

    nameHeader.focus();
    await user.keyboard('{Enter}');
    expect(nameHeader).toHaveAttribute('aria-sort', 'descending');
    expect(nameHeader).toHaveAttribute('data-sort', 'desc');
    expect(getOrder()).toEqual(['Charlie', 'Bob', 'Alice']);

    await user.keyboard(' ');
    expect(nameHeader).toHaveAttribute('aria-sort', 'none');
    expect(getOrder()).toEqual(['Charlie', 'Alice', 'Bob']);

    // Non-sortable column click does not alter order
    await user.click(scoreHeader);
    expect(getOrder()).toEqual(['Charlie', 'Alice', 'Bob']);
  });

  it('supports controlled sorting, row selection with Shift range, isRowSelectable, and column visibility', async () => {
    const user = userEvent.setup();
    const onSortChange = vi.fn();

    function ControlledAndSelectableTable() {
      const [sortState, setSortState] = useState<TableSortState | null>({
        key: 'name',
        direction: 'asc',
      });

      const {
        rows,
        visibleColumns,
        headerCheckboxState,
        selectedRowIds,
        selectedCount,
        isRowSelected,
        toggleRow,
        toggleAllRows,
        clearSelection,
        toggleColumnVisibility,
        resetColumnVisibility,
        getTableProps,
        getHeaderCellProps,
        getRowProps,
      } = useTable({
        data: ROWS,
        columns: COLUMNS,
        sortState,
        onSortChange: (next) => {
          onSortChange(next);
          setSortState(next);
        },
        selectable: true,
        getRowId: (row) => row.id,
        isRowSelectable: (row) => row.name !== 'Bob',
      });

      return (
        <div>
          <span data-testid="selected-ids">{selectedRowIds.join(',')}</span>
          <span data-testid="selected-count">{selectedCount}</span>
          <span data-testid="header-state">{String(headerCheckboxState)}</span>
          <button type="button" onClick={() => toggleAllRows()}>
            ToggleAll
          </button>
          <button type="button" onClick={() => clearSelection()}>
            ClearSelection
          </button>
          <button type="button" onClick={() => toggleColumnVisibility('score')}>
            ToggleScoreCol
          </button>
          <button type="button" onClick={() => resetColumnVisibility()}>
            ResetCols
          </button>
          <Table.Root {...getTableProps()}>
            <Table.Header>
              <Table.Row>
                {visibleColumns.map((col) => (
                  <Table.Head key={col.id} {...getHeaderCellProps(col.id)}>
                    {col.id}
                  </Table.Head>
                ))}
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {rows.map((row, index) => (
                <Table.Row key={row.id} data-testid={`row-${row.id}`} {...getRowProps(row, index)}>
                  {visibleColumns.map((col) => (
                    <Table.Cell key={col.id}>
                      {col.id === 'name' ? (
                        <button
                          type="button"
                          onClick={(e) => toggleRow(row.id, { shiftKey: e.shiftKey })}
                          data-selected-flag={isRowSelected(row.id) ? 'yes' : 'no'}
                        >
                          {row.name}
                        </button>
                      ) : (
                        row.score
                      )}
                    </Table.Cell>
                  ))}
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        </div>
      );
    }

    render(<ControlledAndSelectableTable />);

    // Sorted ascending: Alice (id 2), Bob (id 3, non-selectable), Charlie (id 1)
    expect(screen.getByTestId('header-state')).toHaveTextContent('false');

    // Select Alice, then Shift+Click Charlie -> selects Alice + Charlie while skipping Bob
    await user.click(screen.getByRole('button', { name: 'Alice' }));
    expect(screen.getByTestId('header-state')).toHaveTextContent('indeterminate');
    expect(screen.getByTestId('row-2')).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('row-2')).toHaveAttribute('data-selected', '');

    await user.keyboard('{Shift>}');
    await user.click(screen.getByRole('button', { name: 'Charlie' }));
    await user.keyboard('{/Shift}');

    expect(screen.getByTestId('selected-ids')).toHaveTextContent('2,1');
    expect(screen.getByTestId('selected-count')).toHaveTextContent('2');
    expect(screen.getByTestId('header-state')).toHaveTextContent('true');
    expect(screen.getByTestId('row-3')).toHaveAttribute('aria-selected', 'false');

    // Toggle all unselects all
    await user.click(screen.getByRole('button', { name: 'ToggleAll' }));
    expect(screen.getByTestId('selected-count')).toHaveTextContent('0');

    // Toggle all selects selectable rows, clearSelection clears
    await user.click(screen.getByRole('button', { name: 'ToggleAll' }));
    expect(screen.getByTestId('selected-ids')).toHaveTextContent('2,1');
    await user.click(screen.getByRole('button', { name: 'ClearSelection' }));
    expect(screen.getByTestId('selected-count')).toHaveTextContent('0');

    // Controlled sort trigger
    await user.click(screen.getByRole('columnheader', { name: 'name' }));
    expect(onSortChange).toHaveBeenCalledWith({ key: 'name', direction: 'desc' });

    // Column visibility toggle
    expect(screen.getByRole('columnheader', { name: 'score' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'ToggleScoreCol' }));
    expect(screen.queryByRole('columnheader', { name: 'score' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'ResetCols' }));
    expect(screen.getByRole('columnheader', { name: 'score' })).toBeInTheDocument();
  });
});
