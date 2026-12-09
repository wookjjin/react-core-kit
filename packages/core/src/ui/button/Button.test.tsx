'use client';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './Button';

describe('core/ui/button', () => {
  it('renders variant, size, default type="button", and disables during loading', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    const { rerender } = render(
      <Button variant="primary" size="md" onClick={onClick}>
        저장
      </Button>,
    );

    const btn = screen.getByRole('button', { name: '저장' });
    expect(btn).toHaveAttribute('type', 'button');
    expect(btn).toHaveAttribute('data-variant', 'primary');
    expect(btn).toHaveAttribute('data-size', 'md');

    await user.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Button variant="danger" size="sm" loading onClick={onClick}>
        삭제 중
      </Button>,
    );

    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('aria-busy', 'true');
    expect(btn).toHaveAttribute('data-loading', '');
    await user.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('supports asChild anchor composition', () => {
    render(
      <Button asChild variant="ghost">
        <a href="/users">이동</a>
      </Button>,
    );

    const link = screen.getByRole('link', { name: '이동' });
    expect(link).toHaveAttribute('data-variant', 'ghost');
  });
});
