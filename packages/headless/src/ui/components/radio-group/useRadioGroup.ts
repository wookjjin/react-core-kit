'use client';

import { useCallback } from 'react';
import type { ButtonHTMLAttributes, HTMLAttributes } from 'react';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { useControllableState } from '@headless/ui/shared/useControllableState';
import type { UseRadioGroupOptions, UseRadioGroupReturn } from './radioGroup.types';

/** Manages controlled/uncontrolled RadioGroup value, orientation, and ARIA prop getters. */
export function useRadioGroup(options: UseRadioGroupOptions = {}): UseRadioGroupReturn {
  const {
    value: valueProp,
    defaultValue,
    onValueChange,
    orientation = 'vertical',
    disabled = false,
    required = false,
    name,
    loop = true,
  } = options;

  const [value, setValueState] = useControllableState<string | undefined>({
    prop: valueProp,
    defaultProp: defaultValue,
    onChange: (next) => {
      if (next !== undefined) {
        onValueChange?.(next);
      }
    },
  });

  const setValue = useCallback(
    (next: string) => {
      if (disabled) return;
      setValueState(next);
    },
    [disabled, setValueState],
  );

  const getRootProps = useCallback(
    (props?: HTMLAttributes<HTMLDivElement>) => ({
      ...props,
      role: 'radiogroup' as const,
      'aria-orientation': orientation,
      'aria-required': required ? (true as const) : undefined,
      'data-orientation': orientation,
      'data-disabled': disabled ? ('' as const) : undefined,
    }),
    [disabled, orientation, required],
  );

  const getItemProps = useCallback(
    (
      itemValue: string,
      itemOptions?: { disabled?: boolean },
      props?: ButtonHTMLAttributes<HTMLButtonElement>,
    ) => {
      const itemDisabled = Boolean(disabled || itemOptions?.disabled || props?.disabled);
      const isChecked = value === itemValue;
      return {
        ...props,
        type: 'button' as const,
        role: 'radio' as const,
        disabled: itemDisabled,
        'aria-checked': isChecked,
        tabIndex: isChecked ? 0 : -1,
        'data-state': (isChecked ? 'checked' : 'unchecked') as 'checked' | 'unchecked',
        'data-disabled': itemDisabled ? ('' as const) : undefined,
        onClick: composeEventHandlers(props?.onClick, () => {
          if (!itemDisabled) {
            setValue(itemValue);
          }
        }),
      };
    },
    [disabled, setValue, value],
  );

  return {
    value,
    setValue,
    orientation,
    disabled,
    required,
    name,
    loop,
    getRootProps,
    getItemProps,
  };
}
