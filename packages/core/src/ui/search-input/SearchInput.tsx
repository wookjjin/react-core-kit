'use client';

import { useId, useRef } from 'react';
import type { ChangeEvent, InputHTMLAttributes, KeyboardEvent, Ref } from 'react';
import { useOptionalFieldContext } from '@repo/headless/ui/field';
import { composeEventHandlers, composeRefs, useControllableState } from '@repo/headless/ui/shared';
import { CloseIcon, SearchIcon } from '@core/ui/_icons/Icons';
import styles from './SearchInput.module.css';

export type SearchInputSize = 'sm' | 'md';

export interface SearchInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'value' | 'defaultValue'> {
  size?: SearchInputSize;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  onClear?: () => void;
  clearLabel?: string;
  invalid?: boolean;
  ref?: Ref<HTMLInputElement>;
}

/**
 * Search input with leading magnifying glass icon, clear (×) button, and Escape-to-clear behavior.
 */
export function SearchInput({
  id: idProp,
  size = 'md',
  value: valueProp,
  defaultValue = '',
  onValueChange,
  onClear,
  clearLabel = 'Clear search',
  invalid: invalidProp,
  disabled: disabledProp,
  required: requiredProp,
  'aria-describedby': ariaDescribedByProp,
  'aria-invalid': ariaInvalidProp,
  onChange,
  onKeyDown,
  className,
  ref,
  type = 'search',
  ...props
}: SearchInputProps) {
  const field = useOptionalFieldContext();
  const fallbackId = useId();
  const internalRef = useRef<HTMLInputElement | null>(null);

  const [value, setValue] = useControllableState<string>({
    prop: valueProp,
    defaultProp: defaultValue,
    onChange: onValueChange,
  });

  const resolvedId = idProp ?? field?.controlId ?? fallbackId;
  const resolvedInvalid = invalidProp ?? field?.invalid ?? false;
  const resolvedDisabled = disabledProp ?? field?.disabled ?? false;
  const resolvedRequired = requiredProp ?? field?.required ?? false;
  const resolvedDescribedBy = ariaDescribedByProp ?? field?.describedBy;

  const hasValue = value.length > 0;

  const handleClear = () => {
    setValue('');
    onClear?.();
    internalRef.current?.focus();
  };

  return (
    <div
      className={[styles.root, styles[size], className].filter(Boolean).join(' ')}
      data-disabled={resolvedDisabled ? '' : undefined}
      data-invalid={resolvedInvalid ? '' : undefined}
    >
      <SearchIcon className={styles.leadingIcon} />
      <input
        ref={composeRefs(internalRef, ref)}
        id={resolvedId}
        type={type}
        value={value}
        disabled={resolvedDisabled}
        required={resolvedRequired}
        aria-describedby={resolvedDescribedBy}
        aria-invalid={ariaInvalidProp ?? (resolvedInvalid ? true : undefined)}
        data-invalid={resolvedInvalid ? '' : undefined}
        data-size={size}
        className={styles.input}
        onChange={composeEventHandlers(onChange, (event: ChangeEvent<HTMLInputElement>) => {
          setValue(event.target.value);
        })}
        onKeyDown={composeEventHandlers(onKeyDown, (event: KeyboardEvent<HTMLInputElement>) => {
          if (event.key === 'Escape' && hasValue && !resolvedDisabled) {
            event.preventDefault();
            handleClear();
          }
        })}
        {...props}
      />
      {hasValue && !resolvedDisabled ? (
        <button
          type="button"
          className={styles.clearBtn}
          aria-label={clearLabel}
          onClick={handleClear}
        >
          <CloseIcon />
        </button>
      ) : null}
    </div>
  );
}
