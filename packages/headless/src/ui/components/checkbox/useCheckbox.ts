'use client';

import { useCallback } from 'react';
import type { ButtonHTMLAttributes, HTMLAttributes } from 'react';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { useControllableState } from '@headless/ui/shared/useControllableState';
import type {
  CheckboxDataState,
  CheckedState,
  UseCheckboxOptions,
  UseCheckboxReturn,
} from './checkbox.types';

export function getCheckboxDataState(checked: CheckedState): CheckboxDataState {
  if (checked === 'indeterminate') return 'indeterminate';
  return checked ? 'checked' : 'unchecked';
}

/** Manages controlled/uncontrolled tri-state Checkbox accessibility and keyboard behavior. */
export function useCheckbox(options: UseCheckboxOptions = {}): UseCheckboxReturn {
  const {
    checked: checkedProp,
    defaultChecked = false,
    onCheckedChange,
    disabled = false,
    required = false,
  } = options;

  const [checked, setChecked] = useControllableState<CheckedState>({
    prop: checkedProp,
    defaultProp: defaultChecked,
    onChange: onCheckedChange,
  });

  const dataState = getCheckboxDataState(checked);

  const toggle = useCallback(() => {
    if (disabled) return;
    setChecked((prev) => (prev === 'indeterminate' ? true : !prev));
  }, [disabled, setChecked]);

  const getCheckboxProps = useCallback(
    (props?: ButtonHTMLAttributes<HTMLButtonElement>) => ({
      ...props,
      type: 'button' as const,
      role: 'checkbox' as const,
      'aria-checked': checked === 'indeterminate' ? ('mixed' as const) : checked,
      'aria-required': required ? (true as const) : undefined,
      'data-state': dataState,
      'data-disabled': disabled ? ('' as const) : undefined,
      disabled,
      onClick: composeEventHandlers(props?.onClick, () => {
        toggle();
      }),
      onKeyDown: composeEventHandlers(props?.onKeyDown, (event) => {
        // WAI-ARIA checkbox activates with Space/click; prevent Enter from triggering native button click.
        if (event.key === 'Enter') {
          event.preventDefault();
        }
      }),
    }),
    [checked, dataState, disabled, required, toggle],
  );

  const getIndicatorProps = useCallback(
    (props?: HTMLAttributes<HTMLSpanElement>) => ({
      ...props,
      'data-state': dataState,
      'data-disabled': disabled ? ('' as const) : undefined,
    }),
    [dataState, disabled],
  );

  return {
    checked,
    dataState,
    disabled,
    required,
    setChecked,
    toggle,
    getCheckboxProps,
    getIndicatorProps,
  };
}
