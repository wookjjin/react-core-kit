import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Progress } from './Progress';

describe('Progress (core RSC)', () => {
  afterEach(() => {
    cleanup();
  });

  it('exposes progressbar ARIA attributes and clamps out-of-range values', () => {
    render(<Progress label="좌석 사용률" value={24} max={20} valueText="20 / 20석" />);

    const bar = screen.getByRole('progressbar', { name: '좌석 사용률' });
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '20');
    expect(bar).toHaveAttribute('aria-valuenow', '20');
    expect(bar).toHaveAttribute('aria-valuetext', '20 / 20석');
  });

  it('omits aria-valuenow when indeterminate is true', () => {
    render(<Progress indeterminate ariaLabel="동기화 중" />);
    const bar = screen.getByRole('progressbar', { name: '동기화 중' });
    expect(bar).not.toHaveAttribute('aria-valuenow');
  });
});
