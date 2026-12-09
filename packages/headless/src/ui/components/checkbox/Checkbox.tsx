'use client';

import { useMemo } from 'react';
import type { HTMLAttributes, Ref } from 'react';
import { Slot } from '@headless/ui/shared/Slot';
import { createStrictContext } from '@headless/ui/shared/createStrictContext';
import type {
  CheckboxDataState,
  CheckboxIndicatorProps,
  CheckboxRootProps,
  CheckedState,
} from './checkbox.types';
import { useCheckbox } from './useCheckbox';

interface CheckboxContextValue {
  checked: CheckedState;
  dataState: CheckboxDataState;
  disabled: boolean;
  getIndicatorProps: (
    props?: HTMLAttributes<HTMLSpanElement>,
  ) => HTMLAttributes<HTMLSpanElement> & {
    'data-state': CheckboxDataState;
    'data-disabled'?: '';
  };
}

const [CheckboxProvider, useCheckboxContext] =
  createStrictContext<CheckboxContextValue>('Checkbox.Root');

function CheckboxRoot({
  checked: checkedProp,
  defaultChecked,
  onCheckedChange,
  disabled = false,
  required = false,
  name,
  value = 'on',
  asChild = false,
  children,
  ref,
  ...props
}: CheckboxRootProps) {
  const { checked, dataState, getCheckboxProps, getIndicatorProps } = useCheckbox({
    checked: checkedProp,
    defaultChecked,
    onCheckedChange,
    disabled,
    required,
  });

  const contextValue = useMemo<CheckboxContextValue>(
    () => ({
      checked,
      dataState,
      disabled,
      getIndicatorProps,
    }),
    [checked, dataState, disabled, getIndicatorProps],
  );

  const buttonProps = getCheckboxProps(props);

  return (
    <CheckboxProvider value={contextValue}>
      {asChild ? (
        <Slot ref={ref as Ref<HTMLElement>} {...(buttonProps as HTMLAttributes<HTMLElement>)}>
          {children}
        </Slot>
      ) : (
        <button ref={ref} {...buttonProps}>
          {children}
        </button>
      )}
      {name !== undefined && (
        <input
          type="checkbox"
          hidden
          readOnly
          tabIndex={-1}
          aria-hidden="true"
          name={name}
          value={value}
          checked={checked === true}
          disabled={disabled}
          required={required}
        />
      )}
    </CheckboxProvider>
  );
}

function CheckboxIndicator({
  asChild = false,
  forceMount = false,
  children,
  ...props
}: CheckboxIndicatorProps) {
  const ctx = useCheckboxContext('Checkbox.Indicator');
  const isVisible = ctx.checked === true || ctx.checked === 'indeterminate' || forceMount;

  if (!isVisible) {
    return null;
  }

  const indicatorProps = ctx.getIndicatorProps(props);

  if (asChild) {
    return <Slot {...(indicatorProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }

  return <span {...indicatorProps}>{children}</span>;
}

/** Unstyled Compound Checkbox primitives supporting checked, unchecked, and indeterminate states. */
export const Checkbox = {
  Root: CheckboxRoot,
  Indicator: CheckboxIndicator,
};
