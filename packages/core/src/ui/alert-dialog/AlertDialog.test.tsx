import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button } from '@core/ui/button';
import { AlertDialog } from './AlertDialog';

describe('AlertDialog (core)', () => {
  afterEach(() => {
    cleanup();
  });

  it('opens confirmation dialog, focuses Cancel button, and invokes onConfirm', () => {
    const onConfirm = vi.fn();
    render(
      <AlertDialog
        trigger={<Button variant="danger">정지</Button>}
        title="계정 정지 확인"
        description="멤버의 모든 접근 권한이 즉시 비활성화됩니다."
        cancelLabel="취소"
        confirmLabel="정지 실행"
        onConfirm={onConfirm}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '정지' }));

    const dialog = screen.getByRole('alertdialog');
    expect(dialog).toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '취소' }));

    fireEvent.click(screen.getByRole('button', { name: '정지 실행' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });
});
