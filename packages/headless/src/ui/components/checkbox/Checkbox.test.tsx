'use client';

import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Checkbox } from './Checkbox';
import type { CheckedState } from './checkbox.types';

describe('headless/ui/checkbox', () => {
  it('toggles uncontrolled state with click and Space, ignores Enter, and renders indicator', async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();

    render(
      <Checkbox.Root aria-label="약관 동의" onCheckedChange={onCheckedChange}>
        <Checkbox.Indicator data-testid="indicator">✓</Checkbox.Indicator>
      </Checkbox.Root>,
    );

    const checkbox = screen.getByRole('checkbox', { name: '약관 동의' });
    expect(checkbox).toHaveAttribute('aria-checked', 'false');
    expect(checkbox).toHaveAttribute('data-state', 'unchecked');
    expect(screen.queryByTestId('indicator')).not.toBeInTheDocument();

    await user.click(checkbox);
    expect(checkbox).toHaveAttribute('aria-checked', 'true');
    expect(checkbox).toHaveAttribute('data-state', 'checked');
    expect(screen.getByTestId('indicator')).toHaveAttribute('data-state', 'checked');
    expect(onCheckedChange).toHaveBeenLastCalledWith(true);

    checkbox.focus();
    await user.keyboard('{Enter}');
    expect(checkbox).toHaveAttribute('aria-checked', 'true');

    await user.keyboard(' ');
    expect(checkbox).toHaveAttribute('aria-checked', 'false');
    expect(screen.queryByTestId('indicator')).not.toBeInTheDocument();
  });

  it('supports controlled indeterminate state and transitions to true on click', async () => {
    const user = userEvent.setup();

    function ControlledCheckbox() {
      const [checked, setChecked] = useState<CheckedState>('indeterminate');
      return (
        <Checkbox.Root aria-label="전체 선택" checked={checked} onCheckedChange={setChecked}>
          <Checkbox.Indicator data-testid="indicator">-</Checkbox.Indicator>
        </Checkbox.Root>
      );
    }

    render(<ControlledCheckbox />);
    const checkbox = screen.getByRole('checkbox', { name: '전체 선택' });
    expect(checkbox).toHaveAttribute('aria-checked', 'mixed');
    expect(checkbox).toHaveAttribute('data-state', 'indeterminate');
    expect(screen.getByTestId('indicator')).toHaveAttribute('data-state', 'indeterminate');

    await user.click(checkbox);
    expect(checkbox).toHaveAttribute('aria-checked', 'true');
    expect(checkbox).toHaveAttribute('data-state', 'checked');
  });

  it('respects disabled state, renders hidden input with name, supports asChild, and enforces strict context', async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();

    const { container } = render(
      <form>
        <Checkbox.Root
          name="marketing"
          value="yes"
          defaultChecked
          disabled
          onCheckedChange={onCheckedChange}
        >
          <Checkbox.Indicator>✓</Checkbox.Indicator>
        </Checkbox.Root>
        <Checkbox.Root asChild>
          <button type="button" data-testid="custom-check">
            커스텀
          </button>
        </Checkbox.Root>
      </form>,
    );

    const hiddenInput = container.querySelector('input[type="checkbox"][name="marketing"]');
    expect(hiddenInput).toHaveAttribute('value', 'yes');
    expect(hiddenInput).toBeChecked();
    expect(hiddenInput).toBeDisabled();

    const disabledBox = container.querySelector('button[role="checkbox"]')!;
    expect(disabledBox).toHaveAttribute('data-disabled', '');
    await user.click(disabledBox);
    expect(onCheckedChange).not.toHaveBeenCalled();

    const customCheck = screen.getByTestId('custom-check');
    expect(customCheck).toHaveAttribute('role', 'checkbox');
    await user.click(customCheck);
    expect(customCheck).toHaveAttribute('data-state', 'checked');

    expect(() => render(<Checkbox.Indicator>✓</Checkbox.Indicator>)).toThrow(
      '<Checkbox.Indicator> must be rendered inside <Checkbox.Root>.',
    );
  });
});
