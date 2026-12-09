'use client';

import { useMemo } from 'react';
import type { HTMLAttributes, Ref } from 'react';
import { Slot } from '@headless/ui/shared/Slot';
import { createStrictContext } from '@headless/ui/shared/createStrictContext';
import type { SwitchDataState, SwitchRootProps, SwitchThumbProps } from './switch.types';
import { useSwitch } from './useSwitch';

interface SwitchContextValue {
  checked: boolean;
  dataState: SwitchDataState;
  disabled: boolean;
  getThumbProps: (
    props?: HTMLAttributes<HTMLSpanElement>,
  ) => HTMLAttributes<HTMLSpanElement> & {
    'data-state': SwitchDataState;
    'data-disabled'?: '';
  };
}

const [SwitchProvider, useSwitchContext] =
  createStrictContext<SwitchContextValue>('Switch.Root');

function SwitchRoot({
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
}: SwitchRootProps) {
  const { checked, dataState, getSwitchProps, getThumbProps } = useSwitch({
    checked: checkedProp,
    defaultChecked,
    onCheckedChange,
    disabled,
    required,
  });

  const contextValue = useMemo<SwitchContextValue>(
    () => ({
      checked,
      dataState,
      disabled,
      getThumbProps,
    }),
    [checked, dataState, disabled, getThumbProps],
  );

  const switchProps = getSwitchProps(props);

  return (
    <SwitchProvider value={contextValue}>
      {asChild ? (
        <Slot ref={ref as Ref<HTMLElement>} {...(switchProps as HTMLAttributes<HTMLElement>)}>
          {children}
        </Slot>
      ) : (
        <button ref={ref} {...switchProps}>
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
          checked={checked}
          disabled={disabled}
          required={required}
        />
      )}
    </SwitchProvider>
  );
}

function SwitchThumb({ asChild = false, children, ...props }: SwitchThumbProps) {
  const ctx = useSwitchContext('Switch.Thumb');
  const thumbProps = ctx.getThumbProps(props);

  if (asChild) {
    return <Slot {...(thumbProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }

  return <span {...thumbProps}>{children}</span>;
}

/** Unstyled Compound Switch primitives for boolean toggles with accessible role="switch". */
export const Switch = {
  Root: SwitchRoot,
  Thumb: SwitchThumb,
};
