'use client';

import { useMemo } from 'react';
import type { HTMLAttributes } from 'react';
import { Slot } from '@headless/ui/shared/Slot';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { composeRefs } from '@headless/ui/shared/composeRefs';
import { createStrictContext } from '@headless/ui/shared/createStrictContext';
import { useOptionalFieldContext } from '@headless/ui/components/field/Field';
import { Popover } from '@headless/ui/components/popover/Popover';
import type {
  DatePickerContentProps,
  DatePickerGridProps,
  DatePickerHeaderProps,
  DatePickerLabels,
  DatePickerNavButtonProps,
  DatePickerPortalProps,
  DatePickerRootProps,
  DatePickerTitleProps,
  DatePickerTriggerProps,
  UseDatePickerReturn,
} from './datePicker.types';
import { formatCalendarTitle, getLocaleWeekdays } from './calendarUtils';
import { useDatePicker } from './useDatePicker';

const DEFAULT_WEEKDAYS_SUN = ['일', '월', '화', '수', '목', '금', '토'];
const DEFAULT_WEEKDAYS_MON = ['월', '화', '수', '목', '금', '토', '일'];

interface DatePickerContextValue extends UseDatePickerReturn {
  disabled: boolean;
  weekStartsOn: 0 | 1;
  locale?: string;
  labels?: DatePickerLabels;
}

const [DatePickerProvider, useDatePickerContext] =
  createStrictContext<DatePickerContextValue>('DatePicker.Root');

function DatePickerRoot({
  children,
  mode = 'single',
  value,
  defaultValue = null,
  onValueChange,
  rangeValue,
  defaultRangeValue,
  onRangeValueChange,
  minDate,
  maxDate,
  disabledDates,
  weekStartsOn = 0,
  open,
  defaultOpen = false,
  onOpenChange,
  disabled: disabledProp = false,
  closeOnSelect = true,
  locale,
  labels,
}: DatePickerRootProps) {
  const field = useOptionalFieldContext();
  const disabled = Boolean(disabledProp || field?.disabled);

  const state = useDatePicker({
    mode,
    value,
    defaultValue,
    onValueChange,
    rangeValue,
    defaultRangeValue,
    onRangeValueChange,
    minDate,
    maxDate,
    disabledDates,
    weekStartsOn,
    open,
    defaultOpen,
    onOpenChange,
    disabled,
    closeOnSelect,
  });

  const contextValue = useMemo<DatePickerContextValue>(
    () => ({
      ...state,
      disabled,
      weekStartsOn,
      locale,
      labels,
    }),
    [disabled, labels, locale, state, weekStartsOn],
  );

  return (
    <DatePickerProvider value={contextValue}>
      <Popover.Root open={state.open} onOpenChange={state.setOpen}>
        {children}
      </Popover.Root>
    </DatePickerProvider>
  );
}

function DatePickerTrigger({
  asChild = false,
  disabled: disabledProp,
  children,
  ...props
}: DatePickerTriggerProps) {
  const { disabled: rootDisabled } = useDatePickerContext('DatePicker.Trigger');
  const field = useOptionalFieldContext();
  const disabled = Boolean(rootDisabled || disabledProp);

  const mergedProps = {
    ...props,
    id: props.id ?? field?.controlId,
    disabled,
    'aria-describedby': props['aria-describedby'] ?? field?.describedBy,
    'aria-invalid': props['aria-invalid'] ?? (field?.invalid ? true : undefined),
    'aria-required': props['aria-required'] ?? (field?.required ? true : undefined),
    'data-disabled': disabled ? ('' as const) : undefined,
    'data-invalid': field?.invalid ? ('' as const) : undefined,
  };

  if (asChild) {
    return (
      <Popover.Trigger asChild {...mergedProps}>
        {children}
      </Popover.Trigger>
    );
  }

  return <Popover.Trigger {...mergedProps}>{children}</Popover.Trigger>;
}

function DatePickerPortal({ children, container, disabled }: DatePickerPortalProps) {
  return (
    <Popover.Portal container={container} disabled={disabled}>
      {children}
    </Popover.Portal>
  );
}

function DatePickerContent({
  asChild = false,
  side = 'bottom',
  align = 'start',
  sideOffset = 6,
  children,
  ...props
}: DatePickerContentProps) {
  return (
    <Popover.Content asChild={asChild} side={side} align={align} sideOffset={sideOffset} {...props}>
      {children}
    </Popover.Content>
  );
}

function DatePickerHeader({ asChild = false, children, ...props }: DatePickerHeaderProps) {
  if (asChild) {
    return <Slot {...(props as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }
  return <div {...props}>{children}</div>;
}

function DatePickerPrevButton({
  asChild = false,
  onClick,
  children,
  ...props
}: DatePickerNavButtonProps) {
  const { goToPrevMonth, labels } = useDatePickerContext('DatePicker.PrevButton');

  const btnProps = {
    'aria-label': labels?.prevMonth ?? 'Previous month',
    ...props,
    type: 'button' as const,
    onClick: composeEventHandlers(onClick, () => {
      goToPrevMonth();
    }),
  };

  if (asChild) {
    return <Slot {...(btnProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }

  return <button {...btnProps}>{children}</button>;
}

function DatePickerNextButton({
  asChild = false,
  onClick,
  children,
  ...props
}: DatePickerNavButtonProps) {
  const { goToNextMonth, labels } = useDatePickerContext('DatePicker.NextButton');

  const btnProps = {
    'aria-label': labels?.nextMonth ?? 'Next month',
    ...props,
    type: 'button' as const,
    onClick: composeEventHandlers(onClick, () => {
      goToNextMonth();
    }),
  };

  if (asChild) {
    return <Slot {...(btnProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }

  return <button {...btnProps}>{children}</button>;
}

function DatePickerTitle({ children, ...props }: DatePickerTitleProps) {
  const { viewYear, viewMonth, locale, labels } = useDatePickerContext('DatePicker.Title');
  const resolvedTitle =
    labels?.formatTitle?.(viewYear, viewMonth) ??
    formatCalendarTitle(viewYear, viewMonth, locale);

  return (
    <span aria-live="polite" {...props}>
      {children ?? resolvedTitle}
    </span>
  );
}

function DatePickerGrid({ weekdayLabels, renderCell, ...props }: DatePickerGridProps) {
  const {
    weeks,
    weekStartsOn,
    locale,
    labels: rootLabels,
    gridRef,
    getGridProps,
    getDayButtonProps,
    registerDayButton,
  } = useDatePickerContext('DatePicker.Grid');

  const labels =
    weekdayLabels ??
    rootLabels?.weekdays ??
    (locale
      ? getLocaleWeekdays(locale, weekStartsOn)
      : weekStartsOn === 1
        ? DEFAULT_WEEKDAYS_MON
        : DEFAULT_WEEKDAYS_SUN);
  const gridProps = getGridProps(props);

  return (
    <div ref={composeRefs(gridRef)} {...gridProps}>
      <div role="row" data-calendar-weekdays="">
        {labels.map((label, index) => (
          <div key={`${label}-${index}`} role="columnheader" aria-label={label}>
            {label}
          </div>
        ))}
      </div>
      {weeks.map((week, weekIndex) => (
        <div key={`week-${weekIndex}`} role="row" data-calendar-row="">
          {week.map((cell) => {
            const rawBtnProps = getDayButtonProps(cell);
            const btnProps = {
              ...rawBtnProps,
              ref: (el: HTMLButtonElement | null) => registerDayButton(cell.dateKey, el),
            };
            return (
              <div
                key={cell.dateKey}
                role="gridcell"
                aria-selected={cell.isSelected}
                data-calendar-cell=""
              >
                {renderCell ? (
                  renderCell(cell, btnProps)
                ) : (
                  <button {...btnProps}>{cell.day}</button>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/**
 * Unstyled Compound DatePicker & DateRangePicker primitives composing Popover and Field,
 * with a 7×6 keyboard-navigable calendar grid (`YYYY-MM-DD`).
 */
export const DatePicker = {
  Root: DatePickerRoot,
  Trigger: DatePickerTrigger,
  Portal: DatePickerPortal,
  Content: DatePickerContent,
  Header: DatePickerHeader,
  PrevButton: DatePickerPrevButton,
  NextButton: DatePickerNextButton,
  Title: DatePickerTitle,
  Grid: DatePickerGrid,
};
