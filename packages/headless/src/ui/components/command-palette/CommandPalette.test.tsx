'use client';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CommandPalette } from './CommandPalette';

describe('CommandPalette (headless)', () => {
  afterEach(() => {
    cleanup();
  });

  it('toggles open on Cmd/Ctrl+K, filters commands, navigates with keyboard, and executes selection', () => {
    const onUsers = vi.fn();
    const onBilling = vi.fn();

    render(
      <CommandPalette.Root>
        <CommandPalette.Portal disabled>
          <CommandPalette.Overlay />
          <CommandPalette.Content>
            <CommandPalette.Input aria-label="명령 검색" placeholder="검색..." />
            <CommandPalette.List>
              <CommandPalette.Group heading="페이지 이동">
                <CommandPalette.Item value="users" keywords={['members']} onSelect={onUsers}>
                  팀 멤버
                </CommandPalette.Item>
                <CommandPalette.Item value="disabled" disabled onSelect={vi.fn()}>
                  잠긴 항목
                </CommandPalette.Item>
                <CommandPalette.Item value="billing" keywords={['invoice']} onSelect={onBilling}>
                  구독 및 청구
                </CommandPalette.Item>
              </CommandPalette.Group>
              <CommandPalette.Empty>검색 결과 없음</CommandPalette.Empty>
            </CommandPalette.List>
          </CommandPalette.Content>
        </CommandPalette.Portal>
      </CommandPalette.Root>,
    );

    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.keyDown(window, { key: 'k', metaKey: true });
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    const input = screen.getByRole('combobox', { name: '명령 검색' });
    expect(document.activeElement).toBe(input);

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(screen.getByRole('option', { name: '구독 및 청구' })).toHaveAttribute(
      'data-highlighted',
      '',
    );

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onBilling).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    const reopenedInput = screen.getByRole('combobox', { name: '명령 검색' });
    fireEvent.change(reopenedInput, { target: { value: 'unknown-xyz' } });
    expect(screen.getByText('검색 결과 없음')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
