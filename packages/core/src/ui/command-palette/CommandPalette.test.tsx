import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CommandPalette } from './CommandPalette';

describe('CommandPalette (core)', () => {
  afterEach(() => {
    cleanup();
  });

  it('opens on Cmd+K, filters commands, and invokes selected command callback', () => {
    const goUsers = vi.fn();
    const goBilling = vi.fn();

    render(
      <CommandPalette
        items={[
          { id: 'users', label: '팀 멤버 관리', group: '이동', shortcut: 'G U', onSelect: goUsers },
          { id: 'billing', label: '구독 및 청구', group: '이동', shortcut: 'G B', onSelect: goBilling },
        ]}
      />,
    );

    fireEvent.keyDown(window, { key: 'k', metaKey: true });
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    const input = screen.getByRole('combobox');
    fireEvent.change(input, { target: { value: '청구' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(goBilling).toHaveBeenCalledTimes(1);
    expect(goUsers).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
