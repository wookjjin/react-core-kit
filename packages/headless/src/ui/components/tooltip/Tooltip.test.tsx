'use client';

import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Tooltip } from './Tooltip';

describe('headless/ui/tooltip', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('opens after hover delay, opens immediately on focus, and dismisses on blur or Escape', () => {
    vi.useFakeTimers();

    render(
      <Tooltip.Root delayDuration={200}>
        <Tooltip.Trigger>도움말</Tooltip.Trigger>
        <Tooltip.Portal disabled>
          <Tooltip.Content>결제가 완료된 상태입니다.</Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>,
    );

    const trigger = screen.getByRole('button', { name: '도움말' });
    expect(trigger).toHaveAttribute('data-state', 'closed');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    fireEvent.mouseEnter(trigger);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(220);
    });
    const tooltip = screen.getByRole('tooltip');
    expect(tooltip).toHaveTextContent('결제가 완료된 상태입니다.');
    expect(trigger).toHaveAttribute('aria-describedby', tooltip.id);

    fireEvent.mouseLeave(trigger);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    fireEvent.focus(trigger);
    expect(screen.getByRole('tooltip')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('throws strict context error outside Tooltip.Root', () => {
    expect(() => render(<Tooltip.Content>고아 툴팁</Tooltip.Content>)).toThrow(
      '<Tooltip.Content> must be rendered inside <Tooltip.Root>.',
    );
  });
});
