'use client';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Dialog } from './Dialog';

describe('core/ui/dialog', () => {
  it('opens from trigger, binds accessible title/description, and closes on close button or Escape', async () => {
    const user = userEvent.setup();

    render(
      <Dialog
        trigger={<button type="button">초대 모달</button>}
        title="새 멤버 초대"
        description="이메일과 역할을 입력하세요."
      >
        <input aria-label="이름" />
      </Dialog>,
    );

    await user.click(screen.getByRole('button', { name: '초대 모달' }));

    const dialog = screen.getByRole('dialog', { name: '새 멤버 초대' });
    expect(dialog).toHaveAccessibleDescription('이메일과 역할을 입력하세요.');

    await user.click(screen.getByRole('button', { name: '닫기' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '초대 모달' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
