import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DatePicker, DateRangePicker } from './DatePicker';

describe('DatePicker & DateRangePicker (core)', () => {
  afterEach(() => {
    cleanup();
  });

  it('selects a date from calendar popover and clears it via clear button', () => {
    const onValueChange = vi.fn();
    render(
      <DatePicker
        ariaLabel="청구 시작일"
        defaultValue="2026-12-08"
        onValueChange={onValueChange}
        clearLabel="날짜 지우기"
      />,
    );

    const trigger = screen.getByRole('button', { name: '청구 시작일' });
    expect(trigger).toHaveTextContent('2026-12-08');

    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('button', { name: '2026-12-15' }));

    expect(onValueChange).toHaveBeenLastCalledWith('2026-12-15');
    expect(trigger).toHaveTextContent('2026-12-15');

    fireEvent.click(screen.getByRole('button', { name: '날짜 지우기' }));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(trigger).toHaveTextContent('날짜 선택');
  });

  it('selects a date range and displays formatted range label', () => {
    const onValueChange = vi.fn();
    render(
      <DateRangePicker
        ariaLabel="청구 기간"
        defaultValue={{ start: '2026-12-05', end: null }}
        onValueChange={onValueChange}
      />,
    );

    const trigger = screen.getByRole('button', { name: '청구 기간' });
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('button', { name: '2026-12-18' }));

    expect(onValueChange).toHaveBeenLastCalledWith({ start: '2026-12-05', end: '2026-12-18' });
    expect(trigger).toHaveTextContent('2026-12-05 ~ 2026-12-18');
  });

  it('forwards locale and custom navigation/title labels to headless DatePicker', () => {
    render(
      <DatePicker
        ariaLabel="Billing start"
        defaultValue="2026-12-08"
        locale="en-US"
        prevMonthLabel="Back month"
        nextMonthLabel="Forward month"
        formatTitle={(y, m) => `${y}.${String(m).padStart(2, '0')}`}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Billing start' }));
    expect(screen.getByText('2026.12')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Back month' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Forward month' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Sun' })).toBeInTheDocument();
  });
});
