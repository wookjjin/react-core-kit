'use client';

import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Toast } from './Toast';
import { useToast } from './useToast';

function ToastHarness() {
  const { toasts, toast } = useToast();
  return (
    <div>
      <button
        type="button"
        onClick={() =>
          toast({
            title: `알림 ${toasts.length + 1}`,
            description: '작업이 완료되었습니다.',
            variant: 'success',
          })
        }
      >
        성공 토스트
      </button>
      <button
        type="button"
        onClick={() =>
          toast({
            title: '오류 발생',
            description: '네트워크를 확인하세요.',
            variant: 'danger',
          })
        }
      >
        오류 토스트
      </button>
      <Toast.Viewport disablePortal>
        {toasts.map((item) => (
          <Toast.Root
            key={item.id}
            toastId={item.id}
            variant={item.variant}
            duration={item.duration}
          >
            <Toast.Title>{item.title}</Toast.Title>
            <Toast.Description>{item.description}</Toast.Description>
            <Toast.Close>닫기</Toast.Close>
          </Toast.Root>
        ))}
      </Toast.Viewport>
    </div>
  );
}

describe('headless/ui/toast', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('queues toasts up to maxVisible, sets ARIA roles, and dismisses via close button and Escape', async () => {
    const user = userEvent.setup();
    render(
      <Toast.Provider maxVisible={2} defaultDuration={0}>
        <ToastHarness />
      </Toast.Provider>,
    );

    const addSuccess = screen.getByRole('button', { name: '성공 토스트' });
    await user.click(addSuccess);
    await user.click(addSuccess);
    expect(screen.getAllByRole('status')).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: '오류 토스트' }));
    // maxVisible=2 drops the oldest toast
    expect(screen.queryByRole('status', { name: /알림 1/ })).not.toBeInTheDocument();
    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.getByRole('alert')).toHaveTextContent('오류 발생');

    // Escape dismisses latest toast (danger alert)
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getAllByRole('status')).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: '닫기' }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('auto-dismisses after duration and pauses/resumes timer on hover', () => {
    vi.useFakeTimers();

    render(
      <Toast.Provider defaultDuration={1000}>
        <ToastHarness />
      </Toast.Provider>,
    );

    fireEvent.click(screen.getByRole('button', { name: '성공 토스트' }));
    const toastEl = screen.getByRole('status');

    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(toastEl).toBeInTheDocument();

    // Pause while hovered
    fireEvent.mouseEnter(toastEl);
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByRole('status')).toBeInTheDocument();

    // Resume and complete remaining ~400ms
    fireEvent.mouseLeave(toastEl);
    act(() => {
      vi.advanceTimersByTime(450);
    });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('throws strict context error outside Toast.Provider', () => {
    expect(() => render(<Toast.Viewport />)).toThrow(
      '<Toast.Viewport> must be rendered inside <Toast.Provider>.',
    );
  });
});
