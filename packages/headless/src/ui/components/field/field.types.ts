'use client';

import type {
  HTMLAttributes,
  LabelHTMLAttributes,
  ReactElement,
  ReactNode,
  Ref,
} from 'react';

export interface UseFieldOptions {
  id?: string;
  invalid?: boolean;
  disabled?: boolean;
  required?: boolean;
  hasDescription?: boolean;
  hasError?: boolean;
}

export interface UseFieldReturn {
  controlId: string;
  labelId: string;
  descriptionId: string;
  errorId: string;
  invalid: boolean;
  disabled: boolean;
  required: boolean;
  describedBy: string | undefined;
  getLabelProps: <T extends LabelHTMLAttributes<HTMLLabelElement>>(
    props?: T,
  ) => T & {
    id: string;
    htmlFor: string;
    'data-invalid'?: '';
    'data-disabled'?: '';
    'data-required'?: '';
  };
  getControlProps: <T extends HTMLAttributes<HTMLElement>>(
    props?: T,
  ) => T & {
    id: string;
    'aria-describedby'?: string;
    'aria-invalid'?: true;
    'aria-required'?: true;
    'data-invalid'?: '';
    'data-disabled'?: '';
  };
  getDescriptionProps: <T extends HTMLAttributes<HTMLParagraphElement>>(
    props?: T,
  ) => T & {
    id: string;
    'data-disabled'?: '';
  };
  getErrorProps: <T extends HTMLAttributes<HTMLParagraphElement>>(
    props?: T,
  ) => T & {
    id: string;
    role: string;
    'aria-live': 'off' | 'polite' | 'assertive';
    'data-invalid': '';
  };
}

export interface FieldContextValue {
  controlId: string;
  labelId: string;
  descriptionId: string;
  errorId: string;
  invalid: boolean;
  disabled: boolean;
  required: boolean;
  describedBy: string | undefined;
  registerDescription: () => () => void;
  registerError: () => () => void;
}

export interface FieldRootProps extends HTMLAttributes<HTMLDivElement> {
  id?: string;
  invalid?: boolean;
  disabled?: boolean;
  required?: boolean;
  asChild?: boolean;
  children?: ReactNode;
}

export interface FieldLabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  asChild?: boolean;
}

export interface FieldControlProps extends HTMLAttributes<HTMLElement> {
  children: ReactElement;
  ref?: Ref<HTMLElement>;
}

export interface FieldDescriptionProps extends HTMLAttributes<HTMLParagraphElement> {
  asChild?: boolean;
}

export interface FieldErrorProps extends HTMLAttributes<HTMLParagraphElement> {
  asChild?: boolean;
  forceMount?: boolean;
}
