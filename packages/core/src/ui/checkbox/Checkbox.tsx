'use client';

import { useId } from 'react';
import type { MouseEventHandler, ReactNode, Ref } from 'react';
import { Checkbox as HeadlessCheckbox, type CheckedState } from '@repo/headless/ui/checkbox';
import { useOptionalFieldContext } from '@repo/headless/ui/field';
import { useControllableState } from '@repo/headless/ui/shared';
import { CheckIcon, MinusIcon } from '@core/ui/_icons/Icons';
import styles from './Checkbox.module.css';

export type { CheckedState };

export interface CheckboxProps {
  id?: string;
  checked?: CheckedState;
  defaultChecked?: CheckedState;
  onCheckedChange?: (checked: CheckedState) => void;
  disabled?: boolean;
  required?: boolean;
  invalid?: boolean;
  name?: string;
  value?: string;
  label?: ReactNode;
  description?: ReactNode;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
}

/** Styled tri-state Checkbox built on @repo/headless/ui/checkbox with optional sibling label/description. */
export function Checkbox({
  id: idProp,
  checked: checkedProp,
  defaultChecked = false,
  onCheckedChange,
  disabled: disabledProp,
  required: requiredProp,
  invalid: invalidProp,
  name,
  value,
  label,
  description,
  ariaLabel,
  ariaDescribedBy: ariaDescribedByProp,
  onClick,
  className,
  ref,
}: CheckboxProps) {
  const field = useOptionalFieldContext();
  const fallbackId = useId();
  const resolvedId = idProp ?? field?.controlId ?? fallbackId;
  const resolvedDisabled = disabledProp ?? field?.disabled ?? false;
  const resolvedRequired = requiredProp ?? field?.required ?? false;
  const resolvedInvalid = invalidProp ?? field?.invalid ?? false;
  const descriptionId = description !== undefined ? `${resolvedId}-description` : undefined;
  const resolvedDescribedBy =
    [ariaDescribedByProp ?? field?.describedBy, descriptionId].filter(Boolean).join(' ') ||
    undefined;

  const [currentChecked, setCurrentChecked] = useControllableState<CheckedState>({
    prop: checkedProp,
    defaultProp: defaultChecked,
    onChange: onCheckedChange,
  });

  const rootClass = [styles.root, className].filter(Boolean).join(' ');

  return (
    <div
      className={rootClass}
      data-disabled={resolvedDisabled ? '' : undefined}
      data-invalid={resolvedInvalid ? '' : undefined}
    >
      <HeadlessCheckbox.Root
        ref={ref}
        id={resolvedId}
        checked={currentChecked}
        onCheckedChange={setCurrentChecked}
        disabled={resolvedDisabled}
        required={resolvedRequired}
        name={name}
        value={value}
        aria-label={ariaLabel}
        aria-describedby={resolvedDescribedBy}
        aria-invalid={resolvedInvalid ? true : undefined}
        data-invalid={resolvedInvalid ? '' : undefined}
        onClick={onClick}
        className={styles.box}
      >
        <HeadlessCheckbox.Indicator className={styles.indicator}>
          {currentChecked === 'indeterminate' ? <MinusIcon /> : <CheckIcon />}
        </HeadlessCheckbox.Indicator>
      </HeadlessCheckbox.Root>
      {(label !== undefined || description !== undefined) && (
        <div className={styles.textGroup}>
          {label !== undefined && (
            <label htmlFor={resolvedId} className={styles.label}>
              {label}
            </label>
          )}
          {description !== undefined && (
            <p id={descriptionId} className={styles.description}>
              {description}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
