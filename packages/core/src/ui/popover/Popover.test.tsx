'use client';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Popover } from './Popover';

describe('core/ui/popover', () => {
  it('opens portaled popover from trigger and closes on Escape', async () => {
    const user = userEvent.setup();

    render(
      <Popover trigger={<button type="button">권한 안내</button>} title="역할별 권한">
        <p>관리자는 모든 설정을 변경할 수 있습니다.</p>
      </Popover>,
    );

    const trigger = screen.getByRole('button', { name: '권한 안내' });
    expect(trigger).toHaveAttribute('data-state', 'closed');

    await user.click(trigger);
    expect(trigger).toHaveAttribute('data-state', 'open');
    expect(screen.getByText('역할별 권한')).toBeInTheDocument();
    expect(screen.getByText('관리자는 모든 설정을 변경할 수 있습니다.')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByText('역할별 권한')).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute('data-state', 'closed');
  });
});
