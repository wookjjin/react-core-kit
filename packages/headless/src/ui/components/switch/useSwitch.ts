'use client';

import { useCallback } from 'react';
import type { ButtonHTMLAttributes, HTMLAttributes } from 'react';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { useControllableState } from '@headless/ui/shared/useControllableState';
import type { SwitchDataState, UseSwitchOptions, UseSwitchReturn } from './switch.types';

/** Manages controlled/uncontrolled Switch accessibility and state transitions. */
export function useSwitch(options: UseSwitchOptions = {}): UseSwitchReturn {
  const {
    checked: checkedProp,
    defaultChecked = false,
    onCheckedChange,
    disabled = false,
    required = false,
  } = options;

  const [checked, setChecked] = useControllableState<boolean>({
    prop: checkedProp,
    defaultProp: defaultChecked,
    onChange: onCheckedChange,
  });

  const dataState: SwitchDataState = checked ? 'checked' : 'unchecked';

  const toggle = useCallback(() => {
    if (disabled) return;
    setChecked((prev) => !prev);
  }, [disabled, setChecked]);

  const getSwitchProps = useCallback(
    (props?: ButtonHTMLAttributes<HTMLButtonElement>) => ({
      ...props,
      type: 'button' as const,
      role: 'switch' as const,
      'aria-checked': checked,
      'aria-required': required ? (true as const) : undefined,
      'data-state': dataState,
      'data-disabled': disabled ? ('' as const) : undefined,
      disabled,
      onClick: composeEventHandlers(props?.onClick, () => {
        toggle();
      }),
    }),
    [checked, dataState, disabled, required, toggle],
  );

  const getThumbProps = useCallback(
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
    getSwitchProps,
    getThumbProps,
  };
}
