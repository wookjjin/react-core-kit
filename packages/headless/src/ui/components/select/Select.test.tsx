'use client';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Select } from './Select';
import type { HeadlessSelectOption } from './select.types';
import { useSelect } from './useSelect';

const OPTIONS: HeadlessSelectOption<'admin' | 'manager' | 'member'>[] = [
  { value: 'admin', label: '관리자' },
  { value: 'manager', label: '매니저', disabled: true },
  { value: 'member', label: '일반 멤버' },
];

describe('headless/ui/select', () => {
  it('supports keyboard navigation, skips disabled items, and retains selected label after close', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(
      <Select.Root defaultValue="admin" onValueChange={onValueChange}>
        <Select.Trigger aria-label="역할 선택">
          <Select.Value placeholder="선택" />
        </Select.Trigger>
        <Select.Content>
          {OPTIONS.map((opt) => (
            <Select.Item
              key={opt.value}
              value={opt.value}
              label={opt.label}
              disabled={opt.disabled}
            >
              {opt.label}
            </Select.Item>
          ))}
        </Select.Content>
      </Select.Root>,
    );

    const trigger = screen.getByRole('combobox', { name: '역할 선택' });
    expect(trigger).toHaveAttribute('data-state', 'closed');

    trigger.focus();
    await user.keyboard('{ArrowDown}');
    expect(trigger).toHaveAttribute('data-state', 'open');
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    // Pressing ArrowDown skips disabled 'manager' and highlights 'member'
    await user.keyboard('{ArrowDown}');
    const memberOption = screen.getByRole('option', { name: '일반 멤버' });
    expect(memberOption).toHaveAttribute('data-highlighted', '');

    await user.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenCalledWith('member');
    expect(trigger).toHaveAttribute('data-state', 'closed');
    expect(trigger).toHaveTextContent('일반 멤버');
  });

  it('dismisses on outside click and Escape and supports Select.Portal + asChild', async () => {
    const user = userEvent.setup();

    render(
      <div>
        <Select.Root defaultValue="admin">
          <Select.Trigger asChild>
            <button type="button" data-testid="custom-trigger">
              <Select.Value />
            </button>
          </Select.Trigger>
          <Select.Portal>
            <Select.Content data-testid="portaled-listbox">
              <Select.Item value="admin" label="관리자">
                관리자
              </Select.Item>
            </Select.Content>
          </Select.Portal>
        </Select.Root>
        <button type="button">Outside</button>
      </div>,
    );

    const trigger = screen.getByTestId('custom-trigger');
    await user.click(trigger);
    expect(screen.getByTestId('portaled-listbox')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Outside' }));
    expect(screen.queryByTestId('portaled-listbox')).not.toBeInTheDocument();

    await user.click(trigger);
    expect(screen.getByTestId('portaled-listbox')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByTestId('portaled-listbox')).not.toBeInTheDocument();
  });

  it('renders Select.Value explicit label before opening and positions popper content in document.body', async () => {
    const user = userEvent.setup();

    render(
      <div data-testid="clipped-wrapper" style={{ overflow: 'hidden' }}>
        <Select.Root defaultValue="admin">
          <Select.Trigger aria-label="포퍼 선택">
            <Select.Value>관리자</Select.Value>
          </Select.Trigger>
          <Select.Portal>
            <Select.Content position="popper" data-testid="popper-listbox">
              <Select.Item value="admin" label="관리자">
                관리자
              </Select.Item>
              <Select.Item value="member" label="일반 멤버">
                일반 멤버
              </Select.Item>
            </Select.Content>
          </Select.Portal>
        </Select.Root>
      </div>,
    );

    const trigger = screen.getByRole('combobox', { name: '포퍼 선택' });
    expect(trigger).toHaveTextContent('관리자');

    await user.click(trigger);
    const listbox = screen.getByTestId('popper-listbox');
    expect(screen.getByTestId('clipped-wrapper')).not.toContainElement(listbox);
    expect(listbox).toHaveAttribute('data-side', 'bottom');
    expect(listbox).toHaveStyle({ position: 'fixed' });
  });

  it('throws strict context error when Select.Trigger is used outside Select.Root', () => {
    expect(() =>
      render(
        <Select.Trigger>
          <span>Orphan</span>
        </Select.Trigger>,
      ),
    ).toThrow('<Select.Trigger> must be rendered inside <Select.Root>.');
  });

  it('useSelect hook manages ARIA attributes and keyboard selection', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    function HookSelect() {
      const { open, selectedOption, containerRef, getTriggerProps, getListboxProps, getOptionProps } =
        useSelect({
          options: OPTIONS,
          defaultValue: 'admin',
          onValueChange,
        });

      return (
        <div ref={containerRef}>
          <button {...getTriggerProps({ 'aria-label': 'Hook Select' })}>
            {selectedOption?.label}
          </button>
          {open && (
            <ul {...getListboxProps()}>
              {OPTIONS.map((opt, idx) => (
                <li key={opt.value} {...getOptionProps(opt, idx)}>
                  {opt.label}
                </li>
              ))}
            </ul>
          )}
        </div>
      );
    }

    render(<HookSelect />);
    const trigger = screen.getByRole('combobox', { name: 'Hook Select' });
    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    await user.click(screen.getByRole('option', { name: '일반 멤버' }));
    expect(onValueChange).toHaveBeenCalledWith('member');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveTextContent('일반 멤버');
  });
});
