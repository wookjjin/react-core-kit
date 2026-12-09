'use client';

import type { ButtonHTMLAttributes, HTMLAttributes, Ref } from 'react';

export type CheckedState = boolean | 'indeterminate';

export type CheckboxDataState = 'checked' | 'unchecked' | 'indeterminate';

export interface UseCheckboxOptions {
  checked?: CheckedState;
  defaultChecked?: CheckedState;
  onCheckedChange?: (checked: CheckedState) => void;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  value?: string;
}

export interface UseCheckboxReturn {
  checked: CheckedState;
  dataState: CheckboxDataState;
  disabled: boolean;
  required: boolean;
  setChecked: (next: CheckedState) => void;
  toggle: () => void;
  getCheckboxProps: (
    props?: ButtonHTMLAttributes<HTMLButtonElement>,
  ) => ButtonHTMLAttributes<HTMLButtonElement> & {
    type: 'button';
    role: 'checkbox';
    'aria-checked': boolean | 'mixed';
    'aria-required'?: true;
    'data-state': CheckboxDataState;
    'data-disabled'?: '';
  };
  getIndicatorProps: (
    props?: HTMLAttributes<HTMLSpanElement>,
  ) => HTMLAttributes<HTMLSpanElement> & {
    'data-state': CheckboxDataState;
    'data-disabled'?: '';
  };
}

export interface CheckboxRootProps
  extends Omit<
      ButtonHTMLAttributes<HTMLButtonElement>,
      'checked' | 'defaultChecked' | 'onChange' | 'value'
    >,
    UseCheckboxOptions {
  asChild?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

export interface CheckboxIndicatorProps extends HTMLAttributes<HTMLSpanElement> {
  asChild?: boolean;
  forceMount?: boolean;
}
