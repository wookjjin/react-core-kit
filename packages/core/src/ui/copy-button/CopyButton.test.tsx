import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CopyButton } from './CopyButton';

describe('CopyButton (core)', () => {
  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  it('copies value to clipboard, toggles CheckIcon feedback state, and resets after delay', async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, {
      clipboard: { writeText },
    });
    const onCopied = vi.fn();

    render(
      <CopyButton
        value="minjun@example.com"
        label="이메일 복사"
        copiedLabel="복사됨"
        showLabel
        resetDelayMs={1000}
        onCopied={onCopied}
      />,
    );

    const btn = screen.getByRole('button', { name: '이메일 복사' });
    await act(async () => {
      fireEvent.click(btn);
    });

    expect(writeText).toHaveBeenCalledWith('minjun@example.com');
    expect(onCopied).toHaveBeenCalledWith('minjun@example.com');
    expect(btn).toHaveAttribute('data-copied', '');
    expect(btn).toHaveTextContent('복사됨');

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(btn).not.toHaveAttribute('data-copied');
    expect(btn).toHaveTextContent('이메일 복사');
  });
});
