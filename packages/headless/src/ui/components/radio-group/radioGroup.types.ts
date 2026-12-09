'use client';

import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode, Ref } from 'react';

export type RadioGroupOrientation = 'vertical' | 'horizontal';

export interface UseRadioGroupOptions {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  orientation?: RadioGroupOrientation;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  loop?: boolean;
}

export interface UseRadioGroupReturn {
  value: string | undefined;
  setValue: (next: string) => void;
  orientation: RadioGroupOrientation;
  disabled: boolean;
  required: boolean;
  name?: string;
  loop: boolean;
  getRootProps: (props?: HTMLAttributes<HTMLDivElement>) => HTMLAttributes<HTMLDivElement> & {
    role: 'radiogroup';
    'aria-orientation': RadioGroupOrientation;
    'aria-required'?: true;
    'data-orientation': RadioGroupOrientation;
    'data-disabled'?: '';
  };
  getItemProps: (
    itemValue: string,
    options?: { disabled?: boolean },
    props?: ButtonHTMLAttributes<HTMLButtonElement>,
  ) => ButtonHTMLAttributes<HTMLButtonElement> & {
    type: 'button';
    role: 'radio';
    'aria-checked': boolean;
    tabIndex: number;
    'data-state': 'checked' | 'unchecked';
    'data-disabled'?: '';
  };
}

export interface RadioGroupRootProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue'>,
    UseRadioGroupOptions {
  asChild?: boolean;
  children?: ReactNode;
}

export interface RadioGroupItemProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'value'> {
  value: string;
  disabled?: boolean;
  asChild?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

export interface RadioGroupIndicatorProps extends HTMLAttributes<HTMLSpanElement> {
  asChild?: boolean;
  forceMount?: boolean;
}
