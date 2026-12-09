'use client';

import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Switch } from './Switch';

describe('headless/ui/switch', () => {
  it('toggles via click, Space, and Enter, syncing aria-checked and data-state on Root and Thumb', async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();

    render(
      <Switch.Root aria-label="이메일 알림" onCheckedChange={onCheckedChange}>
        <Switch.Thumb data-testid="thumb" />
      </Switch.Root>,
    );

    const toggle = screen.getByRole('switch', { name: '이메일 알림' });
    const thumb = screen.getByTestId('thumb');

    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(toggle).toHaveAttribute('data-state', 'unchecked');
    expect(thumb).toHaveAttribute('data-state', 'unchecked');

    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(toggle).toHaveAttribute('data-state', 'checked');
    expect(thumb).toHaveAttribute('data-state', 'checked');
    expect(onCheckedChange).toHaveBeenLastCalledWith(true);

    toggle.focus();
    await user.keyboard(' ');
    expect(toggle).toHaveAttribute('aria-checked', 'false');

    await user.keyboard('{Enter}');
    expect(toggle).toHaveAttribute('aria-checked', 'true');
  });

  it('supports controlled mode, disabled state, hidden input, asChild, and strict context', async () => {
    const user = userEvent.setup();

    function ControlledSwitch() {
      const [checked, setChecked] = useState(false);
      return (
        <Switch.Root
          aria-label="제어 스위치"
          checked={checked}
          onCheckedChange={setChecked}
          name="auto_send"
          value="enabled"
        >
          <Switch.Thumb data-testid="controlled-thumb" />
        </Switch.Root>
      );
    }

    const { container } = render(
      <div>
        <ControlledSwitch />
        <Switch.Root aria-label="비활성 스위치" disabled defaultChecked>
          <Switch.Thumb data-testid="disabled-thumb" />
        </Switch.Root>
        <Switch.Root asChild aria-label="커스텀 스위치">
          <button type="button" data-testid="custom-switch">
            <Switch.Thumb />
          </button>
        </Switch.Root>
      </div>,
    );

    const controlled = screen.getByRole('switch', { name: '제어 스위치' });
    const hiddenInput = container.querySelector('input[type="checkbox"][name="auto_send"]');
    expect(hiddenInput).toHaveAttribute('value', 'enabled');
    expect(hiddenInput).not.toBeChecked();

    await user.click(controlled);
    expect(controlled).toHaveAttribute('aria-checked', 'true');
    expect(hiddenInput).toBeChecked();

    const disabledSwitch = screen.getByRole('switch', { name: '비활성 스위치' });
    expect(disabledSwitch).toHaveAttribute('data-disabled', '');
    expect(screen.getByTestId('disabled-thumb')).toHaveAttribute('data-disabled', '');
    await user.click(disabledSwitch);
    expect(disabledSwitch).toHaveAttribute('aria-checked', 'true');

    const customSwitch = screen.getByTestId('custom-switch');
    expect(customSwitch).toHaveAttribute('role', 'switch');
    await user.click(customSwitch);
    expect(customSwitch).toHaveAttribute('data-state', 'checked');

    expect(() => render(<Switch.Thumb />)).toThrow(
      '<Switch.Thumb> must be rendered inside <Switch.Root>.',
    );
  });
});
