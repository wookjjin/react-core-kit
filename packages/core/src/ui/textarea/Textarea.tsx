'use client';

import { useId } from 'react';
import type { Ref, TextareaHTMLAttributes } from 'react';
import { useOptionalFieldContext } from '@repo/headless/ui/field';
import styles from './Textarea.module.css';

export type TextareaResize = 'vertical' | 'none' | 'both';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
  resize?: TextareaResize;
  ref?: Ref<HTMLTextAreaElement>;
}

/** Styled multiline textarea matching Input tokens with automatic Field ARIA binding. */
export function Textarea({
  id: idProp,
  invalid: invalidProp,
  disabled: disabledProp,
  required: requiredProp,
  resize = 'vertical',
  'aria-describedby': ariaDescribedByProp,
  'aria-invalid': ariaInvalidProp,
  className,
  ref,
  ...props
}: TextareaProps) {
  const field = useOptionalFieldContext();
  const fallbackId = useId();

  const resolvedId = idProp ?? field?.controlId ?? fallbackId;
  const resolvedInvalid = invalidProp ?? field?.invalid ?? false;
  const resolvedDisabled = disabledProp ?? field?.disabled ?? false;
  const resolvedRequired = requiredProp ?? field?.required ?? false;
  const resolvedDescribedBy = ariaDescribedByProp ?? field?.describedBy;

  const classes = [styles.textarea, className].filter(Boolean).join(' ');

  return (
    <textarea
      ref={ref}
      id={resolvedId}
      disabled={resolvedDisabled}
      required={resolvedRequired}
      aria-describedby={resolvedDescribedBy}
      aria-invalid={ariaInvalidProp ?? (resolvedInvalid ? true : undefined)}
      data-invalid={resolvedInvalid ? '' : undefined}
      data-resize={resize}
      className={classes}
      {...props}
    />
  );
}
