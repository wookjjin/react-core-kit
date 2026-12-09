'use client';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Switch } from './Switch';

describe('core/ui/switch', () => {
  it('toggles once when clicking its sibling label and binds description', async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();

    render(
      <Switch
        label="초대 메일 즉시 발송"
        description="끄면 초대 링크만 생성합니다."
        defaultChecked
        onCheckedChange={onCheckedChange}
      />,
    );

    const toggle = screen.getByRole('switch', { name: '초대 메일 즉시 발송' });
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(toggle).toHaveAccessibleDescription('끄면 초대 링크만 생성합니다.');

    await user.click(screen.getByText('초대 메일 즉시 발송'));
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    expect(onCheckedChange).toHaveBeenLastCalledWith(false);
  });
});
