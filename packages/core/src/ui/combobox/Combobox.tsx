'use client';

import type { ReactNode } from 'react';
import { Combobox as HeadlessCombobox } from '@repo/headless/ui/combobox';
import { useOptionalFieldContext } from '@repo/headless/ui/field';
import { useControllableState } from '@repo/headless/ui/shared';
import { CheckIcon, ChevronDownIcon, CloseIcon } from '@core/ui/_icons/Icons';
import styles from './Combobox.module.css';

export interface CoreComboboxOption<T extends string = string> {
  value: T;
  label: string;
  disabled?: boolean;
}

export interface ComboboxProps<T extends string = string> {
  id?: string;
  options: ReadonlyArray<CoreComboboxOption<T>>;
  multiple?: boolean;
  value?: T | ReadonlyArray<T>;
  defaultValue?: T | ReadonlyArray<T>;
  onValueChange?: (value: T | T[]) => void;
  placeholder?: string;
  emptyMessage?: ReactNode;
  disabled?: boolean;
  invalid?: boolean;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  className?: string;
}

/**
 * Filterable single or multi-select Combobox built on @repo/headless/ui/combobox
 * with Portal popper positioning and Field ARIA binding.
 */
export function Combobox<T extends string = string>({
  id,
  options,
  multiple = false,
  value: valueProp,
  defaultValue,
  onValueChange,
  placeholder = 'Search or select...',
  emptyMessage = 'No matching options.',
  disabled,
  invalid,
  ariaLabel,
  ariaDescribedBy,
  className,
}: ComboboxProps<T>) {
  const field = useOptionalFieldContext();
  const resolvedId = id ?? field?.controlId;
  const resolvedDisabled = disabled ?? field?.disabled ?? false;
  const resolvedInvalid = invalid ?? field?.invalid ?? false;
  const resolvedDescribedBy = ariaDescribedBy ?? field?.describedBy;

  const [selectedValue, setSelectedValue] = useControllableState<
    T | ReadonlyArray<T> | undefined
  >({
    prop: valueProp,
    defaultProp: defaultValue,
    onChange: (next) => {
      if (next !== undefined) {
        onValueChange?.(next as T | T[]);
      }
    },
  });

  const selectedArray: T[] = Array.isArray(selectedValue)
    ? [...selectedValue]
    : typeof selectedValue === 'string' && selectedValue !== ''
      ? [selectedValue as T]
      : [];

  const labelByValue = new Map(options.map((opt) => [opt.value, opt.label]));
  const rootClass = [styles.root, className].filter(Boolean).join(' ');

  const removeTag = (val: T) => {
    if (resolvedDisabled) return;
    setSelectedValue(selectedArray.filter((item) => item !== val));
  };

  return (
    <HeadlessCombobox.Root
      multiple={multiple}
      value={selectedValue}
      onValueChange={(next) => setSelectedValue(next as T | T[])}
      disabled={resolvedDisabled}
      className={rootClass}
    >
      <div
        className={styles.control}
        data-invalid={resolvedInvalid ? '' : undefined}
        data-disabled={resolvedDisabled ? '' : undefined}
      >
        {multiple && selectedArray.length > 0 ? (
          <div className={styles.chips}>
            {selectedArray.map((val) => {
              const label = labelByValue.get(val) ?? val;
              return (
                <span key={val} className={styles.chip}>
                  <span>{label}</span>
                  <button
                    type="button"
                    className={styles.chipRemove}
                    aria-label={`Remove ${label}`}
                    disabled={resolvedDisabled}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => removeTag(val)}
                  >
                    <CloseIcon />
                  </button>
                </span>
              );
            })}
          </div>
        ) : null}
        <div className={styles.inputRow}>
          <HeadlessCombobox.Input
            id={resolvedId}
            placeholder={placeholder}
            aria-label={ariaLabel}
            aria-describedby={resolvedDescribedBy}
            aria-invalid={resolvedInvalid ? true : undefined}
            className={styles.input}
          />
          <HeadlessCombobox.Trigger
            className={styles.trigger}
            aria-label="Toggle options"
          >
            <ChevronDownIcon className={styles.chevron} />
          </HeadlessCombobox.Trigger>
        </div>
      </div>
      <HeadlessCombobox.Portal>
        <HeadlessCombobox.Content position="popper" sideOffset={4} className={styles.content}>
          {options.map((option) => (
            <HeadlessCombobox.Item
              key={option.value}
              value={option.value}
              label={option.label}
              disabled={option.disabled}
              className={styles.item}
            >
              <span>{option.label}</span>
              <CheckIcon className={styles.check} />
            </HeadlessCombobox.Item>
          ))}
          <HeadlessCombobox.Empty className={styles.empty}>{emptyMessage}</HeadlessCombobox.Empty>
        </HeadlessCombobox.Content>
      </HeadlessCombobox.Portal>
    </HeadlessCombobox.Root>
  );
}
