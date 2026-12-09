'use client';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Table } from './Table';

interface Item {
  id: string;
  name: string;
  amount: string;
}

describe('core/ui/table', () => {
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
});
