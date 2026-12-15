'use client';

import { useState } from 'react';
import { DatePicker as HeadlessDatePicker, getTodayDateKey } from '@repo/headless/ui/date-picker';
import type { DateRange } from '@repo/headless/ui/date-picker';
import { useOptionalFieldContext } from '@repo/headless/ui/field';
import { useControllableState } from '@repo/headless/ui/shared';
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon, CloseIcon } from '@core/ui/_icons/Icons';
import styles from './DatePicker.module.css';

export type { DateRange } from '@repo/headless/ui/date-picker';

export interface DatePickerProps {
  id?: string;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  minDate?: string;
  maxDate?: string;
  disabledDates?: (dateKey: string) => boolean;
  weekStartsOn?: 0 | 1;
  locale?: string;
  placeholder?: string;
  clearable?: boolean;
  clearLabel?: string;
  todayLabel?: string;
  prevMonthLabel?: string;
  nextMonthLabel?: string;
  weekdayLabels?: ReadonlyArray<string>;
  formatTitle?: (viewYear: number, viewMonth: number) => string;
  disabled?: boolean;
  invalid?: boolean;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  className?: string;
}

export interface DateRangePreset {
  id?: string;
  label: string;
  range: DateRange;
  disabled?: boolean;
}

export interface DateRangePickerProps {
  id?: string;
  value?: DateRange;
  defaultValue?: DateRange;
  onValueChange?: (range: DateRange) => void;
  minDate?: string;
  maxDate?: string;
  disabledDates?: (dateKey: string) => boolean;
  presets?: ReadonlyArray<DateRangePreset>;
  presetsLabel?: string;
  weekStartsOn?: 0 | 1;
  locale?: string;
  placeholder?: string;
  selectingLabel?: string;
  clearable?: boolean;
  clearLabel?: string;
  prevMonthLabel?: string;
  nextMonthLabel?: string;
  weekdayLabels?: ReadonlyArray<string>;
  formatTitle?: (viewYear: number, viewMonth: number) => string;
  disabled?: boolean;
  invalid?: boolean;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  className?: string;
}

const EMPTY_RANGE: DateRange = { start: null, end: null };

/** Single-date calendar picker built on @repo/headless/ui/date-picker with Popover and Field support. */
export function DatePicker({
  id,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  minDate,
  maxDate,
  disabledDates,
  weekStartsOn = 0,
  locale,
  placeholder = '날짜 선택',
  clearable = true,
  clearLabel = '날짜 초기화',
  todayLabel = '오늘',
  prevMonthLabel = '이전 달',
  nextMonthLabel = '다음 달',
  weekdayLabels,
  formatTitle,
  disabled,
  invalid,
  ariaLabel,
  ariaDescribedBy,
  className,
}: DatePickerProps) {
  const field = useOptionalFieldContext();
  const resolvedId = id ?? field?.controlId;
  const resolvedDisabled = disabled ?? field?.disabled ?? false;
  const resolvedInvalid = invalid ?? field?.invalid ?? false;
  const resolvedDescribedBy = ariaDescribedBy ?? field?.describedBy;

  const [value, setValue] = useControllableState<string | null>({
    prop: valueProp,
    defaultProp: defaultValue,
    onChange: onValueChange,
  });

  const handleSelectToday = () => {
    const todayKey = getTodayDateKey();
    if (minDate && todayKey < minDate) return;
    if (maxDate && todayKey > maxDate) return;
    if (disabledDates?.(todayKey)) return;
    setValue(todayKey);
  };

  return (
    <div className={[styles.root, className].filter(Boolean).join(' ')}>
      <HeadlessDatePicker.Root
        mode="single"
        value={value}
        onValueChange={setValue}
        minDate={minDate}
        maxDate={maxDate}
        disabledDates={disabledDates}
        weekStartsOn={weekStartsOn}
        locale={locale}
        labels={formatTitle ? { formatTitle } : undefined}
        disabled={resolvedDisabled}
      >
        <div className={styles.triggerWrap}>
          <HeadlessDatePicker.Trigger
            id={resolvedId}
            aria-label={ariaLabel}
            aria-describedby={resolvedDescribedBy}
            aria-invalid={resolvedInvalid ? true : undefined}
            data-invalid={resolvedInvalid ? '' : undefined}
            className={styles.trigger}
          >
            <CalendarIcon className={styles.icon} />
            <span className={value ? styles.valueText : styles.placeholder}>
              {value ?? placeholder}
            </span>
          </HeadlessDatePicker.Trigger>
          {clearable && value && !resolvedDisabled ? (
            <button
              type="button"
              className={styles.clearBtn}
              aria-label={clearLabel}
              onClick={() => setValue(null)}
            >
              <CloseIcon />
            </button>
          ) : null}
        </div>

        <HeadlessDatePicker.Portal>
          <HeadlessDatePicker.Content className={styles.content}>
            <HeadlessDatePicker.Header className={styles.header}>
              <HeadlessDatePicker.PrevButton className={styles.navBtn} aria-label={prevMonthLabel}>
                <ChevronLeftIcon />
              </HeadlessDatePicker.PrevButton>
              <HeadlessDatePicker.Title className={styles.title} />
              <HeadlessDatePicker.NextButton className={styles.navBtn} aria-label={nextMonthLabel}>
                <ChevronRightIcon />
              </HeadlessDatePicker.NextButton>
            </HeadlessDatePicker.Header>
            <HeadlessDatePicker.Grid
              className={styles.grid}
              weekdayLabels={weekdayLabels}
              renderCell={(cell, buttonProps) => (
                <button
                  {...buttonProps}
                  className={styles.dayBtn}
                >
                  {cell.day}
                </button>
              )}
            />
            <div className={styles.footer}>
              <button
                type="button"
                className={styles.footerBtn}
                onClick={handleSelectToday}
              >
                {todayLabel}
              </button>
              {clearable ? (
                <button
                  type="button"
                  className={styles.footerBtn}
                  onClick={() => setValue(null)}
                >
                  {clearLabel}
                </button>
              ) : null}
            </div>
          </HeadlessDatePicker.Content>
        </HeadlessDatePicker.Portal>
      </HeadlessDatePicker.Root>
    </div>
  );
}

/** Date range picker selecting start and end dates (`YYYY-MM-DD`) inside one 7×6 calendar popover. */
export function DateRangePicker({
  id,
  value: valueProp,
  defaultValue = EMPTY_RANGE,
  onValueChange,
  minDate,
  maxDate,
  disabledDates,
  presets,
  presetsLabel = '빠른 기간 선택',
  weekStartsOn = 0,
  locale,
  placeholder = '기간 선택',
  selectingLabel = '선택 중',
  clearable = true,
  clearLabel = '기간 초기화',
  prevMonthLabel = '이전 달',
  nextMonthLabel = '다음 달',
  weekdayLabels,
  formatTitle,
  disabled,
  invalid,
  ariaLabel,
  ariaDescribedBy,
  className,
}: DateRangePickerProps) {
  const field = useOptionalFieldContext();
  const resolvedId = id ?? field?.controlId;
  const resolvedDisabled = disabled ?? field?.disabled ?? false;
  const resolvedInvalid = invalid ?? field?.invalid ?? false;
  const resolvedDescribedBy = ariaDescribedBy ?? field?.describedBy;

  const [open, setOpen] = useState(false);

  const [range, setRange] = useControllableState<DateRange>({
    prop: valueProp,
    defaultProp: defaultValue,
    onChange: onValueChange,
  });

  const isPresetDisabled = (preset: DateRangePreset): boolean => {
    if (preset.disabled) return true;
    const endpoints = [preset.range.start, preset.range.end].filter((d): d is string => Boolean(d));
    for (const dayKey of endpoints) {
      if (minDate && dayKey < minDate) return true;
      if (maxDate && dayKey > maxDate) return true;
      if (disabledDates?.(dayKey)) return true;
    }
    return false;
  };

  const hasRange = Boolean(range.start || range.end);
  const displayText = range.start
    ? range.end
      ? `${range.start} ~ ${range.end}`
      : `${range.start} ~ ${selectingLabel}`
    : placeholder;

  return (
    <div className={[styles.root, className].filter(Boolean).join(' ')}>
      <HeadlessDatePicker.Root
        mode="range"
        open={open}
        onOpenChange={setOpen}
        rangeValue={range}
        onRangeValueChange={setRange}
        minDate={minDate}
        maxDate={maxDate}
        disabledDates={disabledDates}
        weekStartsOn={weekStartsOn}
        locale={locale}
        labels={formatTitle ? { formatTitle } : undefined}
        disabled={resolvedDisabled}
      >
        <div className={styles.triggerWrap}>
          <HeadlessDatePicker.Trigger
            id={resolvedId}
            aria-label={ariaLabel}
            aria-describedby={resolvedDescribedBy}
            aria-invalid={resolvedInvalid ? true : undefined}
            data-invalid={resolvedInvalid ? '' : undefined}
            className={styles.trigger}
          >
            <CalendarIcon className={styles.icon} />
            <span className={hasRange ? styles.valueText : styles.placeholder}>{displayText}</span>
          </HeadlessDatePicker.Trigger>
          {clearable && hasRange && !resolvedDisabled ? (
            <button
              type="button"
              className={styles.clearBtn}
              aria-label={clearLabel}
              onClick={() => setRange(EMPTY_RANGE)}
            >
              <CloseIcon />
            </button>
          ) : null}
        </div>

        <HeadlessDatePicker.Portal>
          <HeadlessDatePicker.Content className={styles.content}>
            {presets && presets.length > 0 ? (
              <div className={styles.presetList} role="group" aria-label={presetsLabel}>
                {presets.map((preset) => {
                  const isActive =
                    range.start === preset.range.start && range.end === preset.range.end;
                  const presetDisabled = isPresetDisabled(preset);
                  return (
                    <button
                      key={preset.id ?? preset.label}
                      type="button"
                      className={styles.presetBtn}
                      disabled={presetDisabled}
                      data-selected={isActive ? '' : undefined}
                      onClick={() => {
                        setRange(preset.range);
                        setOpen(false);
                      }}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            ) : null}
            <HeadlessDatePicker.Header className={styles.header}>
              <HeadlessDatePicker.PrevButton className={styles.navBtn} aria-label={prevMonthLabel}>
                <ChevronLeftIcon />
              </HeadlessDatePicker.PrevButton>
              <HeadlessDatePicker.Title className={styles.title} />
              <HeadlessDatePicker.NextButton className={styles.navBtn} aria-label={nextMonthLabel}>
                <ChevronRightIcon />
              </HeadlessDatePicker.NextButton>
            </HeadlessDatePicker.Header>
            <HeadlessDatePicker.Grid
              className={styles.grid}
              weekdayLabels={weekdayLabels}
              renderCell={(cell, buttonProps) => (
                <button {...buttonProps} className={styles.dayBtn}>
                  {cell.day}
                </button>
              )}
            />
            {clearable ? (
              <div className={styles.footer}>
                <button
                  type="button"
                  className={styles.footerBtn}
                  onClick={() => setRange(EMPTY_RANGE)}
                >
                  {clearLabel}
                </button>
              </div>
            ) : null}
          </HeadlessDatePicker.Content>
        </HeadlessDatePicker.Portal>
      </HeadlessDatePicker.Root>
    </div>
  );
}
