'use client';

import { useId } from 'react';
import type { ReactNode } from 'react';
import { useOptionalFieldContext } from '@repo/headless/ui/field';
import {
  RadioGroup as HeadlessRadioGroup,
  type RadioGroupOrientation,
} from '@repo/headless/ui/radio-group';
import styles from './RadioGroup.module.css';

export interface CoreRadioOption<T extends string = string> {
  value: T;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
}

export interface RadioGroupProps<T extends string = string> {
  id?: string;
  options: ReadonlyArray<CoreRadioOption<T>>;
  value?: T;
  defaultValue?: T;
  onValueChange?: (value: T) => void;
  orientation?: RadioGroupOrientation;
  disabled?: boolean;
  required?: boolean;
  invalid?: boolean;
  name?: string;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  className?: string;
}

/** Styled RadioGroup built on @repo/headless/ui/radio-group with Field integration and option descriptions. */
export function RadioGroup<T extends string = string>({
  id: idProp,
  options,
  value,
  defaultValue,
  onValueChange,
  orientation = 'vertical',
  disabled: disabledProp,
  required: requiredProp,
  invalid: invalidProp,
  name,
  ariaLabel,
  ariaDescribedBy: ariaDescribedByProp,
  className,
}: RadioGroupProps<T>) {
  const field = useOptionalFieldContext();
  const fallbackId = useId();
  const resolvedId = idProp ?? field?.controlId ?? fallbackId;
  const resolvedDisabled = disabledProp ?? field?.disabled ?? false;
  const resolvedRequired = requiredProp ?? field?.required ?? false;
  const resolvedInvalid = invalidProp ?? field?.invalid ?? false;
  const resolvedDescribedBy = ariaDescribedByProp ?? field?.describedBy;

  const rootClass = [styles.root, className].filter(Boolean).join(' ');

  return (
    <HeadlessRadioGroup.Root
      id={resolvedId}
      value={value}
      defaultValue={defaultValue}
      onValueChange={(next) => onValueChange?.(next as T)}
      orientation={orientation}
      disabled={resolvedDisabled}
      required={resolvedRequired}
      name={name}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabel ? undefined : field?.labelId}
      aria-describedby={resolvedDescribedBy}
      aria-invalid={resolvedInvalid ? true : undefined}
      data-invalid={resolvedInvalid ? '' : undefined}
      className={rootClass}
    >
      {options.map((option) => {
        const optionId = `${resolvedId}-${option.value}`;
        const descriptionId =
          option.description !== undefined ? `${optionId}-description` : undefined;
        const itemDisabled = resolvedDisabled || Boolean(option.disabled);

        return (
          <div
            key={option.value}
            className={styles.optionRow}
            data-disabled={itemDisabled ? '' : undefined}
          >
            <HeadlessRadioGroup.Item
              id={optionId}
              value={option.value}
              disabled={option.disabled}
              aria-describedby={descriptionId}
              data-invalid={resolvedInvalid ? '' : undefined}
              className={styles.radio}
            >
              <HeadlessRadioGroup.Indicator className={styles.indicator} />
            </HeadlessRadioGroup.Item>
            <div className={styles.textGroup}>
              <label htmlFor={optionId} className={styles.label}>
                {option.label}
              </label>
              {option.description !== undefined && (
                <p id={descriptionId} className={styles.description}>
                  {option.description}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </HeadlessRadioGroup.Root>
  );
}
