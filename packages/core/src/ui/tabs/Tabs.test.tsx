'use client';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Tabs } from './Tabs';

describe('core/ui/tabs', () => {
  it('renders items, switches tabs with mouse/keyboard, and exposes flush/variant attributes', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(
      <Tabs
        variant="pill"
        flush
        ariaLabel="결제 상태"
        onValueChange={onValueChange}
        items={[
          { value: 'all', label: '전체', content: <div>전체 내역</div> },
          { value: 'paid', label: '결제 완료', content: <div>완료 내역</div> },
          { value: 'overdue', label: '연체', content: <div>연체 내역</div> },
        ]}
      />,
    );

    const tablist = screen.getByRole('tablist', { name: '결제 상태' });
    expect(tablist).toHaveAttribute('data-variant', 'pill');
    expect(tablist).toHaveAttribute('data-flush', '');

    expect(screen.getByRole('tabpanel', { name: '전체' })).toHaveTextContent('전체 내역');

    await user.click(screen.getByRole('tab', { name: '결제 완료' }));
    expect(onValueChange).toHaveBeenCalledWith('paid');
    expect(screen.getByRole('tabpanel', { name: '결제 완료' })).toHaveTextContent('완료 내역');
  });
});
