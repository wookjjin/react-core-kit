'use client';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ToastProvider, Toaster, useToast } from './Toast';

function ToastDemo({ onAction }: { onAction: () => void }) {
  const { toast } = useToast();
  return (
    <button
      type="button"
      onClick={() =>
        toast({
          variant: 'success',
          title: '저장 완료',
          description: '변경 사항이 반영되었습니다.',
          action: { label: '실행 취소', onClick: onAction },
        })
      }
    >
      토스트 열기
    </button>
  );
}

describe('core/ui/toast', () => {
  it('renders toast with title, description, action, and close button', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();

    render(
      <ToastProvider defaultDuration={0}>
        <ToastDemo onAction={onAction} />
        <Toaster disablePortal />
      </ToastProvider>,
    );

    await user.click(screen.getByRole('button', { name: '토스트 열기' }));

    const toastEl = screen.getByRole('status');
    expect(toastEl).toHaveAttribute('data-variant', 'success');
    expect(toastEl).toHaveTextContent('저장 완료');
    expect(toastEl).toHaveTextContent('변경 사항이 반영되었습니다.');

    await user.click(screen.getByRole('button', { name: '실행 취소' }));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '토스트 열기' }));
    await user.click(screen.getByRole('button', { name: '닫기' }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
