'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ButtonHTMLAttributes, HTMLAttributes, KeyboardEvent } from 'react';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { useControllableState } from '@headless/ui/shared/useControllableState';
import {
  addDays,
  addMonths,
  compareDateKeys,
  getMonthGrid,
  getTodayDateKey,
  parseDateKey,
} from './calendarUtils';
import type { DateRange } from './calendarUtils';
import type {
  CalendarGridCell,
  UseDatePickerOptions,
  UseDatePickerReturn,
} from './datePicker.types';

const EMPTY_RANGE: DateRange = { start: null, end: null };

function resolveInitialAnchorKey(
  mode: 'single' | 'range',
  value: string | null,
  range: DateRange,
  minDate?: string,
): string {
  const preferred = mode === 'range' ? range.start : value;
  if (preferred && parseDateKey(preferred)) return preferred;
  const today = getTodayDateKey();
  if (minDate && parseDateKey(minDate) && compareDateKeys(today, minDate) < 0) {
    return minDate;
  }
  return today;
}

/**
 * Headless DatePicker / DateRangePicker hook managing calendar grid state,
 * range ordering, date constraints, and full 7×6 keyboard navigation.
 */
export function useDatePicker({
  mode = 'single',
  value: valueProp,
  defaultValue = null,
  onValueChange,
  rangeValue: rangeProp,
  defaultRangeValue = EMPTY_RANGE,
  onRangeValueChange,
  minDate,
  maxDate,
  disabledDates,
  weekStartsOn = 0,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  closeOnSelect = true,
}: UseDatePickerOptions = {}): UseDatePickerReturn {
  const [value, setValue] = useControllableState<string | null>({
    prop: valueProp,
    defaultProp: defaultValue,
    onChange: onValueChange,
  });

  const [rangeValue, setRangeValue] = useControllableState<DateRange>({
    prop: rangeProp,
    defaultProp: defaultRangeValue,
    onChange: onRangeValueChange,
  });

  const [open, setOpenState] = useControllableState<boolean>({
    prop: openProp,
    defaultProp: defaultOpen,
    onChange: onOpenChange,
  });

  const initialAnchor = resolveInitialAnchorKey(mode, value, rangeValue, minDate);
  const initialParsed = parseDateKey(initialAnchor) ?? {
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
    day: 1,
  };

  const [viewYear, setViewYear] = useState(initialParsed.year);
  const [viewMonth, setViewMonth] = useState(initialParsed.month);
  const [focusedDateKey, setFocusedDateKey] = useState(initialAnchor);

  const gridRef = useRef<HTMLDivElement | null>(null);
  const dayButtonsRef = useRef<Map<string, HTMLButtonElement>>(new Map());
  const pendingFocusRef = useRef<string | null>(null);

  const setOpen = useCallback(
    (next: boolean) => {
      if (disabled && next) return;
      if (next) {
        const anchor = resolveInitialAnchorKey(mode, value, rangeValue, minDate);
        const parsed = parseDateKey(anchor);
        if (parsed) {
          setViewYear(parsed.year);
          setViewMonth(parsed.month);
        }
        setFocusedDateKey(anchor);
      }
      setOpenState(next);
    },
    [disabled, minDate, mode, rangeValue, setOpenState, value],
  );

  const isDateDisabled = useCallback(
    (dateKey: string) => {
      if (minDate && compareDateKeys(dateKey, minDate) < 0) return true;
      if (maxDate && compareDateKeys(dateKey, maxDate) > 0) return true;
      if (disabledDates?.(dateKey)) return true;
      return false;
    },
    [disabledDates, maxDate, minDate],
  );

  const selectDate = useCallback(
    (dateKey: string) => {
      if (disabled || isDateDisabled(dateKey)) return;

      if (mode === 'single') {
        setValue(dateKey);
        setFocusedDateKey(dateKey);
        if (closeOnSelect) {
          setOpen(false);
        }
        return;
      }

      const { start, end } = rangeValue;
      if (!start || (start && end)) {
        setRangeValue({ start: dateKey, end: null });
        setFocusedDateKey(dateKey);
        return;
      }

      const nextRange: DateRange =
        compareDateKeys(dateKey, start) < 0
          ? { start: dateKey, end: start }
          : { start, end: dateKey };
      setRangeValue(nextRange);
      setFocusedDateKey(dateKey);
      if (closeOnSelect) {
        setOpen(false);
      }
    },
    [closeOnSelect, disabled, isDateDisabled, mode, rangeValue, setOpen, setRangeValue, setValue],
  );

  const clearSelection = useCallback(() => {
    if (disabled) return;
    if (mode === 'single') {
      setValue(null);
    } else {
      setRangeValue(EMPTY_RANGE);
    }
  }, [disabled, mode, setRangeValue, setValue]);

  const goToPrevMonth = useCallback(() => {
    const next = addMonths(viewYear, viewMonth, -1);
    setViewYear(next.year);
    setViewMonth(next.month);
  }, [viewMonth, viewYear]);

  const goToNextMonth = useCallback(() => {
    const next = addMonths(viewYear, viewMonth, 1);
    setViewYear(next.year);
    setViewMonth(next.month);
  }, [viewMonth, viewYear]);

  const goToToday = useCallback(() => {
    const todayKey = getTodayDateKey();
    const parsed = parseDateKey(todayKey);
    if (parsed) {
      setViewYear(parsed.year);
      setViewMonth(parsed.month);
    }
    setFocusedDateKey(todayKey);
    if (!isDateDisabled(todayKey)) {
      selectDate(todayKey);
    }
  }, [isDateDisabled, selectDate]);

  const moveFocusToDate = useCallback((nextKey: string) => {
    const parsed = parseDateKey(nextKey);
    if (!parsed) return;
    pendingFocusRef.current = nextKey;
    setFocusedDateKey(nextKey);
    setViewYear(parsed.year);
    setViewMonth(parsed.month);
  }, []);

  useEffect(() => {
    if (!open) return;
    if (pendingFocusRef.current !== focusedDateKey) return;
    pendingFocusRef.current = null;
    dayButtonsRef.current.get(focusedDateKey)?.focus();
  }, [focusedDateKey, open, viewMonth, viewYear]);

  const cells = useMemo<CalendarGridCell[]>(() => {
    const rawCells = getMonthGrid(viewYear, viewMonth, weekStartsOn);
    return rawCells.map((cell) => {
      const key = cell.dateKey;
      const isRangeStart = mode === 'range' && rangeValue.start === key;
      const isRangeEnd = mode === 'range' && rangeValue.end === key;
      const isSelected =
        mode === 'single' ? value === key : isRangeStart || isRangeEnd;
      const isInRange =
        mode === 'range' &&
        Boolean(rangeValue.start && rangeValue.end) &&
        compareDateKeys(key, rangeValue.start as string) >= 0 &&
        compareDateKeys(key, rangeValue.end as string) <= 0;

      return {
        ...cell,
        isSelected,
        isRangeStart,
        isRangeEnd,
        isInRange,
        isDisabled: isDateDisabled(key),
        isFocused: focusedDateKey === key,
      };
    });
  }, [
    focusedDateKey,
    isDateDisabled,
    mode,
    rangeValue.end,
    rangeValue.start,
    value,
    viewMonth,
    viewYear,
    weekStartsOn,
  ]);

  const weeks = useMemo<CalendarGridCell[][]>(() => {
    const rows: CalendarGridCell[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      rows.push(cells.slice(i, i + 7));
    }
    return rows;
  }, [cells]);

  const registerDayButton = useCallback((dateKey: string, el: HTMLButtonElement | null) => {
    if (el) {
      dayButtonsRef.current.set(dateKey, el);
    } else {
      dayButtonsRef.current.delete(dateKey);
    }
  }, []);

  const handleGridKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      let handled = true;
      switch (event.key) {
        case 'ArrowLeft':
          moveFocusToDate(addDays(focusedDateKey, -1));
          break;
        case 'ArrowRight':
          moveFocusToDate(addDays(focusedDateKey, 1));
          break;
        case 'ArrowUp':
          moveFocusToDate(addDays(focusedDateKey, -7));
          break;
        case 'ArrowDown':
          moveFocusToDate(addDays(focusedDateKey, 7));
          break;
        case 'Home': {
          const parsed = parseDateKey(focusedDateKey);
          if (parsed) {
            const dow = new Date(parsed.year, parsed.month - 1, parsed.day).getDay();
            const offset = -((dow - weekStartsOn + 7) % 7);
            moveFocusToDate(addDays(focusedDateKey, offset));
          }
          break;
        }
        case 'End': {
          const parsed = parseDateKey(focusedDateKey);
          if (parsed) {
            const dow = new Date(parsed.year, parsed.month - 1, parsed.day).getDay();
            const offset = 6 - ((dow - weekStartsOn + 7) % 7);
            moveFocusToDate(addDays(focusedDateKey, offset));
          }
          break;
        }
        case 'PageUp': {
          const parsed = parseDateKey(focusedDateKey);
          if (parsed) {
            const shifted = addMonths(parsed.year, parsed.month, -1);
            const daysInTargetMonth = new Date(shifted.year, shifted.month, 0).getDate();
            const clampedDay = Math.min(parsed.day, daysInTargetMonth);
            const mm = String(shifted.month).padStart(2, '0');
            const dd = String(clampedDay).padStart(2, '0');
            moveFocusToDate(`${String(shifted.year).padStart(4, '0')}-${mm}-${dd}`);
          }
          break;
        }
        case 'PageDown': {
          const parsed = parseDateKey(focusedDateKey);
          if (parsed) {
            const shifted = addMonths(parsed.year, parsed.month, 1);
            const daysInTargetMonth = new Date(shifted.year, shifted.month, 0).getDate();
            const clampedDay = Math.min(parsed.day, daysInTargetMonth);
            const mm = String(shifted.month).padStart(2, '0');
            const dd = String(clampedDay).padStart(2, '0');
            moveFocusToDate(`${String(shifted.year).padStart(4, '0')}-${mm}-${dd}`);
          }
          break;
        }
        case 'Enter':
        case ' ':
          selectDate(focusedDateKey);
          break;
        default:
          handled = false;
          break;
      }

      if (handled) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
    [focusedDateKey, moveFocusToDate, selectDate, weekStartsOn],
  );

  const getGridProps = useCallback(
    (userProps: HTMLAttributes<HTMLDivElement> = {}) => ({
      ...userProps,
      role: 'grid' as const,
      onKeyDown: composeEventHandlers(userProps.onKeyDown, handleGridKeyDown),
    }),
    [handleGridKeyDown],
  );

  const getDayButtonProps = useCallback(
    (
      cell: CalendarGridCell,
      userProps: ButtonHTMLAttributes<HTMLButtonElement> = {},
    ) => ({
      ...userProps,
      type: 'button' as const,
      tabIndex: (cell.isFocused ? 0 : -1) as 0 | -1,
      disabled: cell.isDisabled,
      'aria-label': userProps['aria-label'] ?? cell.dateKey,
      'aria-selected': cell.isSelected,
      'aria-disabled': cell.isDisabled || undefined,
      'data-date': cell.dateKey,
      'data-selected': cell.isSelected ? ('' as const) : undefined,
      'data-range-start': cell.isRangeStart ? ('' as const) : undefined,
      'data-range-end': cell.isRangeEnd ? ('' as const) : undefined,
      'data-in-range': cell.isInRange ? ('' as const) : undefined,
      'data-today': cell.isToday ? ('' as const) : undefined,
      'data-outside-month': !cell.isCurrentMonth ? ('' as const) : undefined,
      'data-disabled': cell.isDisabled ? ('' as const) : undefined,
      onFocus: composeEventHandlers(userProps.onFocus, () => {
        if (focusedDateKey !== cell.dateKey) {
          setFocusedDateKey(cell.dateKey);
        }
      }),
      onClick: composeEventHandlers(userProps.onClick, () => {
        selectDate(cell.dateKey);
      }),
    }),
    [focusedDateKey, selectDate],
  );

  return {
    mode,
    open,
    setOpen,
    value,
    rangeValue,
    viewYear,
    viewMonth,
    focusedDateKey,
    cells,
    weeks,
    selectDate,
    clearSelection,
    goToPrevMonth,
    goToNextMonth,
    goToToday,
    isDateDisabled,
    registerDayButton,
    gridRef,
    getGridProps,
    getDayButtonProps,
  };
}
