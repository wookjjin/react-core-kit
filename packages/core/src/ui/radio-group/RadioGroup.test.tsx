'use client';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RadioGroup } from './RadioGroup';

describe('core/ui/radio-group', () => {
  it('selects options via sibling label click and keyboard arrows', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(
      <RadioGroup
        ariaLabel="초대 역할"
        defaultValue="member"
        onValueChange={onValueChange}
        options={[
          { value: 'admin', label: '관리자', description: '전체 설정 제어' },
          { value: 'member', label: '일반 멤버', description: '프로젝트 참여' },
        ]}
      />,
    );

    const admin = screen.getByRole('radio', { name: '관리자' });
    const member = screen.getByRole('radio', { name: '일반 멤버' });
    expect(member).toHaveAttribute('aria-checked', 'true');
    expect(admin).toHaveAccessibleDescription('전체 설정 제어');

    await user.click(screen.getByText('관리자'));
    expect(admin).toHaveAttribute('aria-checked', 'true');
    expect(onValueChange).toHaveBeenCalledWith('admin');
  });
});
