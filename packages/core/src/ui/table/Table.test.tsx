'use client';

import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Table } from './Table';

interface Item {
  id: string;
  name: string;
  amount: string;
}

describe('core/ui/table', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders emptyMessage, supports borderless/numeric columns, and sorts rows on click', async () => {
    const user = userEvent.setup();
    const { container, rerender } = render(
      <Table<Item>
        borderless
        data={[]}
        columns={[
          { id: 'name', header: '이름', sortable: true, accessor: (r) => r.name, cell: (r) => r.name },
          { id: 'amount', header: '금액', numeric: true, cell: (r) => r.amount },
        ]}
        getRowKey={(r) => r.id}
        emptyMessage="비어 있음"
      />,
    );

    expect(screen.getByText('비어 있음')).toBeInTheDocument();
    expect(container.firstElementChild?.className).toMatch(/borderless/);

    rerender(
      <Table<Item>
        borderless
        data={[
          { id: '1', name: '나', amount: '$200' },
          { id: '2', name: '가', amount: '$100' },
        ]}
        columns={[
          { id: 'name', header: '이름', sortable: true, accessor: (r) => r.name, cell: (r) => r.name },
          { id: 'amount', header: '금액', numeric: true, cell: (r) => r.amount },
        ]}
        getRowKey={(r) => r.id}
      />,
    );

    const header = screen.getByRole('columnheader', { name: '이름' });
    await user.click(header);

    const cells = screen.getAllByRole('cell');
    expect(cells[0]).toHaveTextContent('가');
    expect(cells[1]?.className).toMatch(/tdNumeric/);
    expect(cells[2]).toHaveTextContent('나');
  });

  it('supports selectable checkboxes with Shift range, hiddenColumnIds, and virtualized slicing', async () => {
    const user = userEvent.setup();
    const onSelectedChange = vi.fn();

    const rows: Item[] = [
      { id: '1', name: '김서연', amount: '$100' },
      { id: '2', name: '이도현', amount: '$200' },
      { id: '3', name: '박지우', amount: '$300' },
    ];

    const { rerender } = render(
      <Table<Item>
        selectable
        data={rows}
        columns={[
          { id: 'name', header: '이름', cell: (r) => r.name },
          { id: 'amount', header: '금액', numeric: true, cell: (r) => r.amount },
        ]}
        getRowKey={(r) => r.id}
        getRowSelectLabel={(r) => `${r.name} 선택`}
        onSelectedRowIdsChange={onSelectedChange}
        hiddenColumnIds={['amount']}
      />,
    );

    expect(screen.queryByRole('columnheader', { name: '금액' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: '김서연 선택' }));
    expect(onSelectedChange).toHaveBeenLastCalledWith(['1']);

    await user.keyboard('{Shift>}');
    await user.click(screen.getByRole('checkbox', { name: '박지우 선택' }));
    await user.keyboard('{/Shift}');
    expect(onSelectedChange).toHaveBeenLastCalledWith(['1', '2', '3']);
    expect(screen.getByRole('checkbox', { name: '전체 선택' })).toHaveAttribute(
      'aria-checked',
      'true',
    );

    const largeRows: Item[] = Array.from({ length: 100 }, (_, i) => ({
      id: `row_${i}`,
      name: `멤버 ${i}`,
      amount: `$${i}`,
    }));

    rerender(
      <Table<Item>
        data={largeRows}
        columns={[
          { id: 'name', header: '이름', cell: (r) => r.name },
          { id: 'amount', header: '금액', numeric: true, cell: (r) => r.amount },
        ]}
        getRowKey={(r) => r.id}
        virtualized={{ maxHeight: 220, rowHeight: 44, overscan: 2 }}
      />,
    );

    const table = screen.getByRole('table');
    expect(table).toHaveAttribute('aria-rowcount', '101');
    // Fewer than 100 rows rendered in DOM due to virtual windowing
    const renderedRows = screen.getAllByRole('row');
    expect(renderedRows.length).toBeLessThan(25);
    expect(renderedRows.length).toBeGreaterThan(4);
  });
});
