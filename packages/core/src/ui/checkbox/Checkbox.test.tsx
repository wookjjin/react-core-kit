'use client';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Checkbox } from './Checkbox';

describe('core/ui/checkbox', () => {
  it('toggles once when clicking its sibling label and supports indeterminate state', async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();

    const { rerender } = render(
      <Checkbox
        label="보안 정책 동의"
        description="초대 권한 정책에 동의해야 합니다."
        onCheckedChange={onCheckedChange}
      />,
    );

    const checkbox = screen.getByRole('checkbox', { name: '보안 정책 동의' });
    expect(checkbox).toHaveAccessibleDescription('초대 권한 정책에 동의해야 합니다.');
    expect(checkbox).toHaveAttribute('aria-checked', 'false');

    await user.click(screen.getByText('보안 정책 동의'));
    expect(checkbox).toHaveAttribute('aria-checked', 'true');
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    expect(onCheckedChange).toHaveBeenLastCalledWith(true);

    rerender(<Checkbox label="보안 정책 동의" checked="indeterminate" invalid />);
    expect(checkbox).toHaveAttribute('aria-checked', 'mixed');
    expect(checkbox).toHaveAttribute('data-invalid', '');
  });
});
