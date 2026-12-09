'use client';

import type { ReactNode } from 'react';
import { Field as HeadlessField, useOptionalFieldContext } from '@repo/headless/ui/field';
import styles from './Field.module.css';

export interface FieldProps {
  id?: string;
  label?: ReactNode;
  labelAs?: 'label' | 'span';
  description?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
  children: ReactNode;
}

function FieldGroupLabel({
  required,
  children,
}: {
  required: boolean;
  children: ReactNode;
}) {
  const field = useOptionalFieldContext();
  return (
    <span
      id={field?.labelId}
      className={styles.label}
      data-invalid={field?.invalid ? '' : undefined}
      data-disabled={field?.disabled ? '' : undefined}
      data-required={field?.required ? '' : undefined}
    >
      <span>{children}</span>
      {required && (
        <span className={styles.required} aria-hidden="true">
          *
        </span>
      )}
    </span>
  );
}

/** Styled form field wrapper providing accessible label, description, and error feedback. */
export function Field({
  id,
  label,
  labelAs = 'label',
  description,
  error,
  required = false,
  disabled = false,
  invalid = false,
  className,
  children,
}: FieldProps) {
  const isInvalid = Boolean(error) || invalid;
  const rootClass = [styles.root, className].filter(Boolean).join(' ');

  return (
    <HeadlessField.Root
      id={id}
      invalid={isInvalid}
      disabled={disabled}
      required={required}
      className={rootClass}
    >
      {label !== undefined &&
        (labelAs === 'span' ? (
          <FieldGroupLabel required={required}>{label}</FieldGroupLabel>
        ) : (
          <HeadlessField.Label className={styles.label}>
            <span>{label}</span>
            {required && (
              <span className={styles.required} aria-hidden="true">
                *
              </span>
            )}
          </HeadlessField.Label>
        ))}
      <div className={styles.control}>{children}</div>
      {description !== undefined && (
        <HeadlessField.Description className={styles.description}>
          {description}
        </HeadlessField.Description>
      )}
      {error ? <HeadlessField.Error className={styles.error}>{error}</HeadlessField.Error> : null}
    </HeadlessField.Root>
  );
}
