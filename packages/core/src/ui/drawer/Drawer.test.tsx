import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Button } from '@core/ui/button';
import { Drawer } from './Drawer';

describe('Drawer (core)', () => {
  afterEach(() => {
    cleanup();
  });

  it('opens slide-over drawer with title, body, and closes via close button', () => {
    render(
      <Drawer
        trigger={<Button variant="secondary">상세 보기</Button>}
        title="김민준 · Owner"
        description="최근 활동 및 보안 설정"
        side="right"
        closeLabel="패널 닫기"
      >
        <p>가입일: 2025-02-10</p>
      </Drawer>,
    );

    fireEvent.click(screen.getByRole('button', { name: '상세 보기' }));

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('data-side', 'right');
    expect(screen.getByText('가입일: 2025-02-10')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '패널 닫기' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
