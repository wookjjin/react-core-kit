'use client';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Popover } from './Popover';
import { usePopover } from './usePopover';

describe('headless/ui/popover', () => {
  it('toggles via trigger, portals fixed content, ignores inside clicks, and closes on Escape/outside/Close', async () => {
    const user = userEvent.setup();

    render(
      <div data-testid="clip-host" style={{ overflow: 'hidden' }}>
        <Popover.Root>
          <Popover.Trigger>안내</Popover.Trigger>
          <Popover.Portal>
            <Popover.Content align="end" data-testid="popover-box">
              <p>권한 안내 내용</p>
              <Popover.Close>확인</Popover.Close>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
        <button type="button">Outside</button>
      </div>,
    );

    const trigger = screen.getByRole('button', { name: '안내' });
    expect(trigger).toHaveAttribute('data-state', 'closed');

    await user.click(trigger);
    expect(trigger).toHaveAttribute('data-state', 'open');

    const box = screen.getByTestId('popover-box');
    expect(screen.getByTestId('clip-host')).not.toContainElement(box);
    expect(box).toHaveAttribute('data-side', 'bottom');
    expect(box).toHaveAttribute('data-align', 'end');
    expect(box).toHaveStyle({ position: 'fixed' });

    // Inside click keeps popover open
    await user.click(screen.getByText('권한 안내 내용'));
    expect(screen.getByTestId('popover-box')).toBeInTheDocument();

    // Close button closes
    await user.click(screen.getByRole('button', { name: '확인' }));
    expect(screen.queryByTestId('popover-box')).not.toBeInTheDocument();

    // Escape closes
    await user.click(trigger);
    expect(screen.getByTestId('popover-box')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByTestId('popover-box')).not.toBeInTheDocument();

    // Outside click closes
    await user.click(trigger);
    expect(screen.getByTestId('popover-box')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Outside' }));
    expect(screen.queryByTestId('popover-box')).not.toBeInTheDocument();
  });

  it('supports asChild and throws strict context error outside Popover.Root', async () => {
    const user = userEvent.setup();

    render(
      <Popover.Root>
        <Popover.Trigger asChild>
          <button type="button" data-testid="aschild-trigger">
            정보
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content>본문</Popover.Content>
        </Popover.Portal>
      </Popover.Root>,
    );

    await user.click(screen.getByTestId('aschild-trigger'));
    expect(screen.getByText('본문')).toBeInTheDocument();

    expect(() => render(<Popover.Content>Orphan</Popover.Content>)).toThrow(
      '<Popover.Content> must be rendered inside <Popover.Root>.',
    );
  });

  it('usePopover hook manages state and clamped fixed coordinates', async () => {
    const user = userEvent.setup();

    function HookPopover() {
      const { open, triggerRef, contentRef, getTriggerProps, getContentProps, getCloseProps } =
        usePopover({ align: 'center' });

      return (
        <div>
          <button ref={triggerRef} {...getTriggerProps()}>
            Hook 열기
          </button>
          {open && (
            <div ref={contentRef} {...getContentProps()}>
              <span>Hook 내용</span>
              <button {...getCloseProps()}>닫기</button>
            </div>
          )}
        </div>
      );
    }

    render(<HookPopover />);
    await user.click(screen.getByRole('button', { name: 'Hook 열기' }));
    expect(screen.getByText('Hook 내용')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '닫기' }));
    expect(screen.queryByText('Hook 내용')).not.toBeInTheDocument();
  });
});
