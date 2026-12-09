'use client';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Table } from './Table';
import type { HeadlessTableColumn } from './table.types';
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
});
