import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Slider } from './Slider';

describe('Slider (core)', () => {
  afterEach(() => {
    cleanup();
  });

  it('displays formatted label value and updates via keyboard controls', () => {
    const onValueChange = vi.fn();
    render(
      <Slider
        label="알림 임계값"
        min={50}
        max={100}
        step={5}
        defaultValue={80}
        formatValue={(v) => `${v}%`}
        showMinMax
        onValueChange={onValueChange}
      />,
    );

    expect(screen.getByText('80%')).toBeInTheDocument();
    const slider = screen.getByRole('slider', { name: '알림 임계값' });

    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(onValueChange).toHaveBeenLastCalledWith(85);
    expect(screen.getByText('85%')).toBeInTheDocument();
  });
});
