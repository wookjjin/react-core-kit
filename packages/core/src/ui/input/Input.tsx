'use client';

import { useId } from 'react';
import type { InputHTMLAttributes, Ref } from 'react';
import { useOptionalFieldContext } from '@repo/headless/ui/field';
import styles from './Input.module.css';

export type InputSize = 'sm' | 'md';

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  size?: InputSize;
  invalid?: boolean;
  ref?: Ref<HTMLInputElement>;
}

/** Styled text input that automatically binds ARIA props from an enclosing Field when present. */
export function Input({
  id: idProp,
  size = 'md',
  invalid: invalidProp,
  disabled: disabledProp,
  required: requiredProp,
  'aria-describedby': ariaDescribedByProp,
  'aria-invalid': ariaInvalidProp,
  className,
  ref,
  ...props
}: InputProps) {
  const field = useOptionalFieldContext();
  const fallbackId = useId();

  const resolvedId = idProp ?? field?.controlId ?? fallbackId;
  const resolvedInvalid = invalidProp ?? field?.invalid ?? false;
  const resolvedDisabled = disabledProp ?? field?.disabled ?? false;
  const resolvedRequired = requiredProp ?? field?.required ?? false;
  const resolvedDescribedBy = ariaDescribedByProp ?? field?.describedBy;

  const classes = [styles.input, styles[size], className].filter(Boolean).join(' ');

  return (
    <input
      ref={ref}
      id={resolvedId}
      disabled={resolvedDisabled}
      required={resolvedRequired}
      aria-describedby={resolvedDescribedBy}
      aria-invalid={ariaInvalidProp ?? (resolvedInvalid ? true : undefined)}
      data-invalid={resolvedInvalid ? '' : undefined}
      data-size={size}
      className={classes}
      {...props}
    />
  );
}
