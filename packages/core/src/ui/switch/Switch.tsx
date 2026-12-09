'use client';

import { useId } from 'react';
import type { ReactNode, Ref } from 'react';
import { useOptionalFieldContext } from '@repo/headless/ui/field';
import { Switch as HeadlessSwitch } from '@repo/headless/ui/switch';
import styles from './Switch.module.css';

export interface SwitchProps {
  id?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  required?: boolean;
  invalid?: boolean;
  name?: string;
  value?: string;
  label?: ReactNode;
  description?: ReactNode;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
}

/** Styled boolean Switch built on @repo/headless/ui/switch with optional sibling label/description. */
export function Switch({
  id: idProp,
  checked,
  defaultChecked,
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
  className,
  ref,
}: SwitchProps) {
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

  const rootClass = [styles.root, className].filter(Boolean).join(' ');

  return (
    <div
      className={rootClass}
      data-disabled={resolvedDisabled ? '' : undefined}
      data-invalid={resolvedInvalid ? '' : undefined}
    >
      <HeadlessSwitch.Root
        ref={ref}
        id={resolvedId}
        checked={checked}
        defaultChecked={defaultChecked}
        onCheckedChange={onCheckedChange}
        disabled={resolvedDisabled}
        required={resolvedRequired}
        name={name}
        value={value}
        aria-label={ariaLabel}
        aria-describedby={resolvedDescribedBy}
        aria-invalid={resolvedInvalid ? true : undefined}
        data-invalid={resolvedInvalid ? '' : undefined}
        className={styles.track}
      >
        <HeadlessSwitch.Thumb className={styles.thumb} />
      </HeadlessSwitch.Root>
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
