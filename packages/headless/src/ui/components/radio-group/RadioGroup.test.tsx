'use client';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RadioGroup } from './RadioGroup';

describe('headless/ui/radio-group', () => {
  it('supports arrow-key selection skipping disabled items, roving tabIndex, hidden inputs, and strict context', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    const { container } = render(
      <RadioGroup.Root defaultValue="member" name="role" aria-label="역할" onValueChange={onValueChange}>
        <RadioGroup.Item value="admin" aria-label="관리자">
          <RadioGroup.Indicator data-testid="ind-admin" />
        </RadioGroup.Item>
        <RadioGroup.Item value="manager" aria-label="매니저" disabled>
          <RadioGroup.Indicator data-testid="ind-manager" />
        </RadioGroup.Item>
        <RadioGroup.Item value="member" aria-label="일반 멤버">
          <RadioGroup.Indicator data-testid="ind-member" />
        </RadioGroup.Item>
      </RadioGroup.Root>,
    );

    const admin = screen.getByRole('radio', { name: '관리자' });
    const manager = screen.getByRole('radio', { name: '매니저' });
    const member = screen.getByRole('radio', { name: '일반 멤버' });

    expect(member).toHaveAttribute('aria-checked', 'true');
    expect(member).toHaveAttribute('tabindex', '0');
    expect(admin).toHaveAttribute('tabindex', '-1');
    expect(manager).toBeDisabled();
    expect(screen.getByTestId('ind-member')).toHaveAttribute('data-state', 'checked');
    expect(screen.queryByTestId('ind-admin')).not.toBeInTheDocument();

    member.focus();
    await user.keyboard('{ArrowDown}');
    expect(admin).toHaveFocus();
    expect(admin).toHaveAttribute('aria-checked', 'true');
    expect(onValueChange).toHaveBeenLastCalledWith('admin');

    const hiddenAdmin = container.querySelector('input[type="radio"][value="admin"]');
    expect(hiddenAdmin).toBeChecked();

    await user.keyboard('{ArrowDown}');
    // Skips disabled manager and jumps to member
    expect(member).toHaveFocus();
    expect(member).toHaveAttribute('aria-checked', 'true');

    expect(() =>
      render(<RadioGroup.Item value="orphan">고아</RadioGroup.Item>),
    ).toThrow('<RadioGroup.Item> must be rendered inside <RadioGroup.Root>.');
  });
});
