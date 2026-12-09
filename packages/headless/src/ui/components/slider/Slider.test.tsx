'use client';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Field } from '@headless/ui/components/field/Field';
import { Slider } from './Slider';

describe('Slider (headless)', () => {
  afterEach(() => {
    cleanup();
  });

  it('adjusts value with Arrow, PageUp/Down, and Home/End keys within bounds', () => {
    const onValueChange = vi.fn();
    const onValueCommit = vi.fn();

    render(
      <Field.Root>
        <Field.Label>좌석 수</Field.Label>
        <Slider.Root
          min={5}
          max={50}
          step={5}
          defaultValue={15}
          onValueChange={onValueChange}
          onValueCommit={onValueCommit}
        >
          <Slider.Track>
            <Slider.Range />
            <Slider.Thumb />
          </Slider.Track>
        </Slider.Root>
      </Field.Root>,
    );

    const thumb = screen.getByRole('slider', { name: '좌석 수' });
    expect(thumb).toHaveAttribute('aria-valuemin', '5');
    expect(thumb).toHaveAttribute('aria-valuemax', '50');
    expect(thumb).toHaveAttribute('aria-valuenow', '15');

    fireEvent.keyDown(thumb, { key: 'ArrowRight' });
    expect(thumb).toHaveAttribute('aria-valuenow', '20');
    expect(onValueChange).toHaveBeenLastCalledWith(20);
    expect(onValueCommit).toHaveBeenLastCalledWith(20);

    fireEvent.keyDown(thumb, { key: 'End' });
    expect(thumb).toHaveAttribute('aria-valuenow', '50');

    fireEvent.keyDown(thumb, { key: 'ArrowUp' });
    expect(thumb).toHaveAttribute('aria-valuenow', '50');

    fireEvent.keyDown(thumb, { key: 'Home' });
    expect(thumb).toHaveAttribute('aria-valuenow', '5');

    fireEvent.keyDown(thumb, { key: 'PageUp' });
    expect(thumb).toHaveAttribute('aria-valuenow', '50');
  });

  it('ignores keyboard updates when disabled', () => {
    const onValueChange = vi.fn();
    render(
      <Slider.Root disabled defaultValue={20} onValueChange={onValueChange}>
        <Slider.Track>
          <Slider.Range />
          <Slider.Thumb aria-label="임계값" />
        </Slider.Track>
      </Slider.Root>,
    );

    const thumb = screen.getByRole('slider', { name: '임계값' });
    expect(thumb).toHaveAttribute('aria-disabled', 'true');
    expect(thumb).toHaveAttribute('tabindex', '-1');

    fireEvent.keyDown(thumb, { key: 'ArrowRight' });
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
