'use client';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Pagination } from './Pagination';

describe('core/ui/pagination', () => {
  it('renders summary, active page marker, and navigates via next/page buttons', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();

    render(
      <Pagination
        flush
        defaultPage={1}
        totalPages={3}
        summary="총 15명"
        onPageChange={onPageChange}
      />,
    );

    expect(screen.getByText('총 15명')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '1 페이지' })).toHaveAttribute('aria-current', 'page');

    await user.click(screen.getByRole('button', { name: '다음 페이지' }));
    expect(onPageChange).toHaveBeenLastCalledWith(2);
    expect(screen.getByRole('button', { name: '2 페이지' })).toHaveAttribute('aria-current', 'page');
  });
});
