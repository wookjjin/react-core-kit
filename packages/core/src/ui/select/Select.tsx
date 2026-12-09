'use client';

import { Select as HeadlessSelect } from '@repo/headless/ui/select';
import { useOptionalFieldContext } from '@repo/headless/ui/field';
import { useControllableState } from '@repo/headless/ui/shared';
import { ChevronDownIcon } from '@core/ui/_icons/Icons';
import styles from './Select.module.css';

export interface CoreSelectOption<T extends string = string> {
  value: T;
  label: string;
  disabled?: boolean;
}

export interface SelectProps<T extends string = string> {
  id?: string;
  options: ReadonlyArray<CoreSelectOption<T>>;
  value?: T;
  defaultValue?: T;
  onValueChange?: (value: T) => void;
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  className?: string;
}

/** Default styled Select built on @repo/headless/ui/select with Portal popper positioning. */
export function Select<T extends string = string>({
  id,
  options,
  value: valueProp,
  defaultValue,
  onValueChange,
  placeholder = 'Select...',
  disabled,
  invalid,
  ariaLabel,
  ariaDescribedBy,
  className,
}: SelectProps<T>) {
  const field = useOptionalFieldContext();
  const resolvedId = id ?? field?.controlId;
  const resolvedDisabled = disabled ?? field?.disabled ?? false;
  const resolvedInvalid = invalid ?? field?.invalid ?? false;
  const resolvedDescribedBy = ariaDescribedBy ?? field?.describedBy;

  const [selectedValue, setSelectedValue] = useControllableState<T | undefined>({
    prop: valueProp,
    defaultProp: defaultValue,
    onChange: (next) => {
      if (next !== undefined) {
        onValueChange?.(next);
      }
    },
  });

  const selectedLabel = options.find((opt) => opt.value === selectedValue)?.label;
  const rootClass = [styles.root, className].filter(Boolean).join(' ');

  return (
    <HeadlessSelect.Root
      value={selectedValue}
      onValueChange={(next) => setSelectedValue(next as T)}
      disabled={resolvedDisabled}
      className={rootClass}
    >
      <HeadlessSelect.Trigger
        id={resolvedId}
        className={styles.trigger}
        aria-label={ariaLabel}
        aria-describedby={resolvedDescribedBy}
        aria-invalid={resolvedInvalid ? true : undefined}
        data-invalid={resolvedInvalid ? '' : undefined}
      >
        <HeadlessSelect.Value placeholder={placeholder}>{selectedLabel}</HeadlessSelect.Value>
        <ChevronDownIcon className={styles.chevron} />
      </HeadlessSelect.Trigger>
      <HeadlessSelect.Portal>
        <HeadlessSelect.Content position="popper" sideOffset={4} className={styles.content}>
          {options.map((option) => (
            <HeadlessSelect.Item
              key={option.value}
              value={option.value}
              label={option.label}
              disabled={option.disabled}
              className={styles.item}
            >
              <span>{option.label}</span>
            </HeadlessSelect.Item>
          ))}
        </HeadlessSelect.Content>
      </HeadlessSelect.Portal>
    </HeadlessSelect.Root>
  );
}
