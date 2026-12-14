'use client';

import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode, RefObject } from 'react';
import type { PortalProps } from '@headless/ui/shared/Portal';
import type { PopoverAlign, PopoverSide } from '@headless/ui/components/popover/popover.types';
import type { CalendarCell, DateRange, WeekdayLabelsTuple } from './calendarUtils';

export type DatePickerMode = 'single' | 'range';

export interface DatePickerLabels {
  prevMonth?: string;
  nextMonth?: string;
  weekdays?: WeekdayLabelsTuple;
  formatTitle?: (viewYear: number, viewMonth: number) => string;
}

export interface CalendarGridCell extends CalendarCell {
  isSelected: boolean;
  isRangeStart: boolean;
  isRangeEnd: boolean;
  isInRange: boolean;
  isDisabled: boolean;
  isFocused: boolean;
}

export interface UseDatePickerOptions {
  mode?: DatePickerMode;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  rangeValue?: DateRange;
  defaultRangeValue?: DateRange;
  onRangeValueChange?: (range: DateRange) => void;
  minDate?: string;
  maxDate?: string;
  disabledDates?: (dateKey: string) => boolean;
  weekStartsOn?: 0 | 1;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  closeOnSelect?: boolean;
  locale?: string;
  labels?: DatePickerLabels;
}

export interface UseDatePickerReturn {
  mode: DatePickerMode;
  open: boolean;
  setOpen: (next: boolean) => void;
  value: string | null;
  rangeValue: DateRange;
  viewYear: number;
  viewMonth: number;
  focusedDateKey: string;
  cells: CalendarGridCell[];
  weeks: CalendarGridCell[][];
  selectDate: (dateKey: string) => void;
  clearSelection: () => void;
  goToPrevMonth: () => void;
  goToNextMonth: () => void;
  goToToday: () => void;
  isDateDisabled: (dateKey: string) => boolean;
  registerDayButton: (dateKey: string, el: HTMLButtonElement | null) => void;
  gridRef: RefObject<HTMLDivElement | null>;
  getGridProps: (props?: HTMLAttributes<HTMLDivElement>) => HTMLAttributes<HTMLDivElement> & {
    role: 'grid';
  };
  getDayButtonProps: (
    cell: CalendarGridCell,
    props?: ButtonHTMLAttributes<HTMLButtonElement>,
  ) => ButtonHTMLAttributes<HTMLButtonElement> & {
    type: 'button';
    tabIndex: 0 | -1;
    'data-selected'?: '';
    'data-range-start'?: '';
    'data-range-end'?: '';
    'data-in-range'?: '';
    'data-today'?: '';
    'data-outside-month'?: '';
    'data-disabled'?: '';
  };
}

export interface DatePickerRootProps {
  children: ReactNode;
  mode?: DatePickerMode;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  rangeValue?: DateRange;
  defaultRangeValue?: DateRange;
  onRangeValueChange?: (range: DateRange) => void;
  minDate?: string;
  maxDate?: string;
  disabledDates?: (dateKey: string) => boolean;
  weekStartsOn?: 0 | 1;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  closeOnSelect?: boolean;
  locale?: string;
  labels?: DatePickerLabels;
}

export interface DatePickerTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}

export type DatePickerPortalProps = PortalProps;

export interface DatePickerContentProps extends HTMLAttributes<HTMLDivElement> {
  asChild?: boolean;
  side?: PopoverSide;
  align?: PopoverAlign;
  sideOffset?: number;
}

export interface DatePickerHeaderProps extends HTMLAttributes<HTMLDivElement> {
  asChild?: boolean;
}

export interface DatePickerNavButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}

export interface DatePickerTitleProps extends HTMLAttributes<HTMLSpanElement> {
  children?: ReactNode;
}

export interface DatePickerGridProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  weekdayLabels?: ReadonlyArray<string>;
  renderCell?: (
    cell: CalendarGridCell,
    buttonProps: ButtonHTMLAttributes<HTMLButtonElement>,
  ) => ReactNode;
}
