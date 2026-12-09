'use client';

import type { ButtonHTMLAttributes, HTMLAttributes, Ref } from 'react';

export type SwitchDataState = 'checked' | 'unchecked';

export interface UseSwitchOptions {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  value?: string;
}

export interface UseSwitchReturn {
  checked: boolean;
  dataState: SwitchDataState;
  disabled: boolean;
  required: boolean;
  setChecked: (next: boolean) => void;
  toggle: () => void;
  getSwitchProps: (
    props?: ButtonHTMLAttributes<HTMLButtonElement>,
  ) => ButtonHTMLAttributes<HTMLButtonElement> & {
    type: 'button';
    role: 'switch';
    'aria-checked': boolean;
    'aria-required'?: true;
    'data-state': SwitchDataState;
    'data-disabled'?: '';
  };
  getThumbProps: (
    props?: HTMLAttributes<HTMLSpanElement>,
  ) => HTMLAttributes<HTMLSpanElement> & {
    'data-state': SwitchDataState;
    'data-disabled'?: '';
  };
}

export interface SwitchRootProps
  extends Omit<
      ButtonHTMLAttributes<HTMLButtonElement>,
      'checked' | 'defaultChecked' | 'onChange' | 'value'
    >,
    UseSwitchOptions {
  asChild?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

export interface SwitchThumbProps extends HTMLAttributes<HTMLSpanElement> {
  asChild?: boolean;
}
