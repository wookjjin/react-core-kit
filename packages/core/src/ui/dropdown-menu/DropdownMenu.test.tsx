'use client';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DropdownMenu } from './DropdownMenu';

describe('core/ui/dropdown-menu', () => {
  it('opens from default icon button, renders separator and danger items, and runs action', async () => {
    const user = userEvent.setup();
    const onCopy = vi.fn();
    const onRemove = vi.fn();

    render(
      <DropdownMenu
        ariaLabel="행 작업"
        items={[
          { id: 'copy', label: '이메일 복사', onSelect: onCopy },
          { id: 'remove', label: '권한 해제', danger: true, separatorBefore: true, onSelect: onRemove },
        ]}
      />,
    );

    await user.click(screen.getByRole('button', { name: '행 작업' }));
    expect(screen.getByRole('menu')).toBeInTheDocument();
    expect(screen.getByRole('separator')).toBeInTheDocument();

    const dangerItem = screen.getByRole('menuitem', { name: '권한 해제' });
    expect(dangerItem).toHaveAttribute('data-danger', '');

    await user.click(dangerItem);
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(onCopy).not.toHaveBeenCalled();
  });
});
