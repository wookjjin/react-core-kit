'use client';

import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DateRange } from './calendarUtils';
import { DatePicker } from './DatePicker';

describe('DatePicker (headless)', () => {
  afterEach(() => {
    cleanup();
  });

  it('opens calendar popover, navigates 7x6 grid via keyboard, and selects a single date', () => {
    const onValueChange = vi.fn();

    render(
      <DatePicker.Root defaultValue="2026-12-10" onValueChange={onValueChange}>
        <DatePicker.Trigger>Select date</DatePicker.Trigger>
        <DatePicker.Portal disabled>
          <DatePicker.Content>
            <DatePicker.Header>
              <DatePicker.PrevButton>Prev</DatePicker.PrevButton>
              <DatePicker.Title />
              <DatePicker.NextButton>Next</DatePicker.NextButton>
            </DatePicker.Header>
            <DatePicker.Grid />
          </DatePicker.Content>
        </DatePicker.Portal>
      </DatePicker.Root>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Select date' }));
    expect(screen.getByText('2026년 12월')).toBeInTheDocument();

    const day10 = screen.getByRole('button', { name: '2026-12-10' });
    expect(day10).toHaveAttribute('data-selected', '');
    day10.focus();

    fireEvent.keyDown(day10, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '2026-12-11' }));

    fireEvent.keyDown(screen.getByRole('button', { name: '2026-12-11' }), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '2026-12-18' }));

    fireEvent.keyDown(screen.getByRole('button', { name: '2026-12-18' }), { key: 'Enter' });
    expect(onValueChange).toHaveBeenCalledWith('2026-12-18');
    expect(screen.queryByRole('grid')).toBeNull();
  });

  it('supports range selection with reverse-order normalization and minDate/maxDate constraints', () => {
    function RangeDemo() {
      const [range, setRange] = useState<DateRange>({ start: '2026-12-10', end: null });
      return (
        <div>
          <span data-testid="range-out">
            {range.start ?? 'none'}~{range.end ?? 'none'}
          </span>
          <DatePicker.Root
            mode="range"
            rangeValue={range}
            onRangeValueChange={setRange}
            minDate="2026-12-05"
            maxDate="2026-12-25"
          >
            <DatePicker.Trigger>Pick range</DatePicker.Trigger>
            <DatePicker.Portal disabled>
              <DatePicker.Content>
                <DatePicker.Header>
                  <DatePicker.PrevButton>Prev</DatePicker.PrevButton>
                  <DatePicker.Title />
                  <DatePicker.NextButton>Next</DatePicker.NextButton>
                </DatePicker.Header>
                <DatePicker.Grid />
              </DatePicker.Content>
            </DatePicker.Portal>
          </DatePicker.Root>
        </div>
      );
    }

    render(<RangeDemo />);

    fireEvent.click(screen.getByRole('button', { name: 'Pick range' }));

    expect(screen.getByRole('button', { name: '2026-12-04' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '2026-12-26' })).toBeDisabled();

    // Selecting start then earlier end normalizes chronological order and closes
    fireEvent.click(screen.getByRole('button', { name: '2026-12-15' }));
    expect(screen.getByTestId('range-out')).toHaveTextContent('2026-12-10~2026-12-15');
    expect(screen.queryByRole('grid')).toBeNull();

    // Reopen and pick 2026-12-20 then 2026-12-12 -> auto-swaps to 2026-12-12~2026-12-20
    fireEvent.click(screen.getByRole('button', { name: 'Pick range' }));
    fireEvent.click(screen.getByRole('button', { name: '2026-12-20' }));
    expect(screen.getByRole('grid')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '2026-12-12' }));
    expect(screen.getByTestId('range-out')).toHaveTextContent('2026-12-12~2026-12-20');
  });

  it('closes on Escape key', () => {
    render(
      <DatePicker.Root defaultValue="2026-12-10">
        <DatePicker.Trigger>Date</DatePicker.Trigger>
        <DatePicker.Portal disabled>
          <DatePicker.Content>
            <DatePicker.Grid />
          </DatePicker.Content>
        </DatePicker.Portal>
      </DatePicker.Root>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Date' }));
    expect(screen.getByRole('grid')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('grid')).toBeNull();
  });

  it('formats title and weekdays with locale and allows custom labels overrides', () => {
    render(
      <DatePicker.Root
        defaultValue="2026-12-10"
        locale="en-US"
        weekStartsOn={1}
        labels={{
          prevMonth: 'Earlier month',
          nextMonth: 'Later month',
        }}
      >
        <DatePicker.Trigger>Pick English date</DatePicker.Trigger>
        <DatePicker.Portal disabled>
          <DatePicker.Content>
            <DatePicker.Header>
              <DatePicker.PrevButton>Prev</DatePicker.PrevButton>
              <DatePicker.Title />
              <DatePicker.NextButton>Next</DatePicker.NextButton>
            </DatePicker.Header>
            <DatePicker.Grid />
          </DatePicker.Content>
        </DatePicker.Portal>
      </DatePicker.Root>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Pick English date' }));
    expect(screen.getByText('December 2026')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Earlier month' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Later month' })).toBeInTheDocument();

    const headers = screen.getAllByRole('columnheader').map((el) => el.textContent);
    expect(headers).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
  });
});
