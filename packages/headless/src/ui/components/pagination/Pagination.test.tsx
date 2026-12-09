'use client';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { buildPaginationRange, usePagination } from './usePagination';

describe('headless/ui/pagination', () => {
  it('computes clean page ranges with ellipses only when gaps exceed 1 page', () => {
    const startRange = buildPaginationRange({ page: 1, totalPages: 10 });
    expect(startRange.map((i) => (i.type === 'page' ? i.page : '...'))).toEqual([
      1,
      2,
      3,
      4,
      5,
      '...',
      10,
    ]);

    const midRange = buildPaginationRange({ page: 5, totalPages: 10 });
    expect(midRange.map((i) => (i.type === 'page' ? i.page : '...'))).toEqual([
      1,
      '...',
      4,
      5,
      6,
      '...',
      10,
    ]);

    const compactRange = buildPaginationRange({ page: 2, totalPages: 5 });
    expect(compactRange.map((i) => (i.type === 'page' ? i.page : '...'))).toEqual([
      1,
      2,
      3,
      4,
      5,
    ]);
  });

  it('clamps page state and disables prev/next at boundaries', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();

    function PaginationHarness() {
      const { items, getPrevButtonProps, getNextButtonProps, getPageButtonProps } = usePagination({
        defaultPage: 1,
        totalPages: 4,
        onPageChange,
      });

      return (
        <nav aria-label="페이지">
          <button {...getPrevButtonProps()}>이전</button>
          {items.map((item) =>
            item.type === 'page' ? (
              <button key={item.page} {...getPageButtonProps(item.page)}>
                {item.page}
              </button>
            ) : (
              <span key={item.key}>...</span>
            ),
          )}
          <button {...getNextButtonProps()}>다음</button>
        </nav>
      );
    }

    render(<PaginationHarness />);

    const prev = screen.getByRole('button', { name: '이전' });
    const next = screen.getByRole('button', { name: '다음' });
    expect(prev).toBeDisabled();
    expect(next).not.toBeDisabled();
    expect(screen.getByRole('button', { name: '1' })).toHaveAttribute('aria-current', 'page');

    await user.click(next);
    expect(onPageChange).toHaveBeenLastCalledWith(2);
    expect(prev).not.toBeDisabled();

    await user.click(screen.getByRole('button', { name: '4' }));
    expect(screen.getByRole('button', { name: '4' })).toHaveAttribute('aria-current', 'page');
    expect(next).toBeDisabled();
  });
});
