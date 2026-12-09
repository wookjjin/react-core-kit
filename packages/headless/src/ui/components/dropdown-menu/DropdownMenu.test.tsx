'use client';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DropdownMenu } from './DropdownMenu';

describe('headless/ui/dropdown-menu', () => {
  it('opens menu, skips disabled items on arrow navigation, triggers onSelect, and restores focus on Escape', async () => {
    const user = userEvent.setup();
    const onCopy = vi.fn();
    const onDisabled = vi.fn();
    const onPromote = vi.fn();

    render(
      <DropdownMenu.Root>
        <DropdownMenu.Trigger>작업</DropdownMenu.Trigger>
        <DropdownMenu.Portal disabled>
          <DropdownMenu.Content>
            <DropdownMenu.Item onSelect={onCopy}>이메일 복사</DropdownMenu.Item>
            <DropdownMenu.Item disabled onSelect={onDisabled}>
              비활성 항목
            </DropdownMenu.Item>
            <DropdownMenu.Separator />
            <DropdownMenu.Item danger onSelect={onPromote}>
              권한 변경
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>,
    );

    const trigger = screen.getByRole('button', { name: '작업' });
    trigger.focus();

    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menu')).toBeInTheDocument();

    const copyItem = screen.getByRole('menuitem', { name: '이메일 복사' });
    const promoteItem = screen.getByRole('menuitem', { name: '권한 변경' });
    expect(copyItem).toHaveFocus();

    await user.keyboard('{ArrowDown}');
    // Skips disabled item and moves directly to promoteItem
    expect(promoteItem).toHaveFocus();
    expect(promoteItem).toHaveAttribute('data-danger', '');

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    await user.click(trigger);
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{Enter}');
    expect(onCopy).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(onDisabled).not.toHaveBeenCalled();
    expect(onPromote).not.toHaveBeenCalled();
  });

  it('highlights only the currently hovered item when moving sequentially across multiple items', async () => {
    const user = userEvent.setup();

    render(
      <DropdownMenu.Root>
        <DropdownMenu.Trigger>작업</DropdownMenu.Trigger>
        <DropdownMenu.Portal disabled>
          <DropdownMenu.Content>
            <DropdownMenu.Item>이메일 복사</DropdownMenu.Item>
            <DropdownMenu.Item>관리자로 전환</DropdownMenu.Item>
            <DropdownMenu.Item>초대 메일 재전송</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>,
    );

    await user.click(screen.getByRole('button', { name: '작업' }));

    const item1 = screen.getByRole('menuitem', { name: '이메일 복사' });
    const item2 = screen.getByRole('menuitem', { name: '관리자로 전환' });
    const item3 = screen.getByRole('menuitem', { name: '초대 메일 재전송' });

    await user.hover(item1);
    expect(item1).toHaveAttribute('data-highlighted', '');
    expect(item2).not.toHaveAttribute('data-highlighted');
    expect(item3).not.toHaveAttribute('data-highlighted');

    await user.hover(item2);
    expect(item1).not.toHaveAttribute('data-highlighted');
    expect(item2).toHaveAttribute('data-highlighted', '');
    expect(item3).not.toHaveAttribute('data-highlighted');

    await user.hover(item3);
    expect(item1).not.toHaveAttribute('data-highlighted');
    expect(item2).not.toHaveAttribute('data-highlighted');
    expect(item3).toHaveAttribute('data-highlighted', '');

    await user.unhover(item3);
    expect(item1).not.toHaveAttribute('data-highlighted');
    expect(item2).not.toHaveAttribute('data-highlighted');
    expect(item3).not.toHaveAttribute('data-highlighted');
  });

  it('throws strict context error outside DropdownMenu.Root', () => {
    expect(() => render(<DropdownMenu.Item>고아</DropdownMenu.Item>)).toThrow(
      '<DropdownMenu.Item> must be rendered inside <DropdownMenu.Root>.',
    );
  });
});
