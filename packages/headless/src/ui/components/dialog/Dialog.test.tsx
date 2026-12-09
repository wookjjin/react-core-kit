'use client';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Select } from '@headless/ui/components/select';
import { Dialog } from './Dialog';
import { useDialog } from './useDialog';

describe('headless/ui/dialog', () => {
  it('opens via trigger, binds ARIA title/description, traps Tab focus, and restores focus on close', async () => {
    const user = userEvent.setup();

    render(
      <Dialog.Root>
        <Dialog.Trigger>열기</Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay data-testid="backdrop" />
          <Dialog.Content>
            <Dialog.Title>멤버 초대</Dialog.Title>
            <Dialog.Description>새 팀원을 초대합니다.</Dialog.Description>
            <input aria-label="이름" />
            <Dialog.Close>닫기</Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>,
    );

    const trigger = screen.getByRole('button', { name: '열기' });
    expect(trigger).toHaveAttribute('data-state', 'closed');

    await user.click(trigger);

    const dialog = screen.getByRole('dialog', { name: '멤버 초대' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAccessibleDescription('새 팀원을 초대합니다.');
    expect(document.body.style.overflow).toBe('hidden');

    const input = screen.getByRole('textbox', { name: '이름' });
    const closeBtn = screen.getByRole('button', { name: '닫기' });
    expect(input).toHaveFocus();

    await user.tab();
    expect(closeBtn).toHaveFocus();

    await user.tab();
    expect(input).toHaveFocus();

    await user.click(closeBtn);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');
    expect(trigger).toHaveFocus();
  });

  it('respects closeOnEscape and closeOnOutsideClick flags and supports asChild', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();

    const { rerender } = render(
      <Dialog.Root defaultOpen closeOnEscape={false} closeOnOutsideClick={false} onOpenChange={onOpenChange}>
        <Dialog.Portal>
          <Dialog.Overlay data-testid="overlay" />
          <Dialog.Content>
            <Dialog.Title>고정 모달</Dialog.Title>
            <Dialog.Close asChild>
              <button type="button" data-testid="custom-close">
                확인
              </button>
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>,
    );

    await user.keyboard('{Escape}');
    await user.click(screen.getByTestId('overlay'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();

    rerender(
      <Dialog.Root defaultOpen closeOnEscape closeOnOutsideClick onOpenChange={onOpenChange}>
        <Dialog.Portal>
          <Dialog.Overlay data-testid="overlay" />
          <Dialog.Content>
            <Dialog.Title>고정 모달</Dialog.Title>
            <Dialog.Close asChild>
              <button type="button" data-testid="custom-close">
                확인
              </button>
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>,
    );

    await user.keyboard('{Escape}');
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('dismisses nested Select before dismissing Dialog on Escape', async () => {
    const user = userEvent.setup();

    render(
      <Dialog.Root defaultOpen>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content>
            <Dialog.Title>중첩 테스트</Dialog.Title>
            <Select.Root defaultValue="member">
              <Select.Trigger aria-label="역할">
                <Select.Value>일반 멤버</Select.Value>
              </Select.Trigger>
              <Select.Portal>
                <Select.Content position="popper">
                  <Select.Item value="admin" label="관리자">
                    관리자
                  </Select.Item>
                  <Select.Item value="member" label="일반 멤버">
                    일반 멤버
                  </Select.Item>
                </Select.Content>
              </Select.Portal>
            </Select.Root>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>,
    );

    const selectTrigger = screen.getByRole('combobox', { name: '역할' });
    await user.click(selectTrigger);
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    // First Escape closes only the Select listbox, keeping Dialog open
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Second Escape closes the Dialog
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('throws strict context error when Dialog.Content is used outside Dialog.Root', () => {
    expect(() =>
      render(
        <Dialog.Content>
          <span>Orphan</span>
        </Dialog.Content>,
      ),
    ).toThrow('<Dialog.Content> must be rendered inside <Dialog.Root>.');
  });

  it('useDialog hook manages controlled open state and ARIA props', async () => {
    const user = userEvent.setup();

    function HookDialog() {
      const { open, contentRef, getTriggerProps, getContentProps, getTitleProps, getCloseProps } =
        useDialog();

      return (
        <div>
          <button {...getTriggerProps()}>Hook 열기</button>
          {open && (
            <div ref={contentRef} {...getContentProps()}>
              <h2 {...getTitleProps()}>제목</h2>
              <button {...getCloseProps()}>Hook 닫기</button>
            </div>
          )}
        </div>
      );
    }

    render(<HookDialog />);
    await user.click(screen.getByRole('button', { name: 'Hook 열기' }));
    expect(screen.getByRole('dialog', { name: '제목' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Hook 닫기' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
