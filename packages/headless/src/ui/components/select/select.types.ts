'use client';

import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode, RefObject } from 'react';
import type { PortalProps } from '@headless/ui/shared/Portal';

export interface HeadlessSelectOption<T extends string = string> {
  value: T;
  label: string;
  disabled?: boolean;
}

export interface UseSelectOptions<T extends string = string> {
  options: ReadonlyArray<HeadlessSelectOption<T>>;
  value?: T;
  defaultValue?: T;
  onValueChange?: (value: T) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  ignoreRefs?: ReadonlyArray<RefObject<HTMLElement | null>>;
}

export interface UseSelectReturn<T extends string = string> {
  open: boolean;
  setOpen: (next: boolean) => void;
  value: T | undefined;
  selectedOption: HeadlessSelectOption<T> | undefined;
  highlightedIndex: number;
  setHighlightedIndex: (index: number) => void;
  containerRef: RefObject<HTMLDivElement | null>;
  selectValue: (value: T) => void;
  getTriggerProps: (
    props?: ButtonHTMLAttributes<HTMLButtonElement>,
  ) => ButtonHTMLAttributes<HTMLButtonElement> & {
    type: 'button';
    disabled: boolean;
    'data-state': 'open' | 'closed';
    'data-disabled'?: '';
  };
  getListboxProps: (
    props?: HTMLAttributes<HTMLUListElement>,
  ) => HTMLAttributes<HTMLUListElement> & {
    'data-state': 'open' | 'closed';
  };
  getOptionProps: (
    option: HeadlessSelectOption<T>,
    index: number,
    props?: HTMLAttributes<HTMLLIElement>,
  ) => HTMLAttributes<HTMLLIElement> & {
    'data-selected'?: '';
    'data-highlighted'?: '';
    'data-disabled'?: '';
  };
}

export interface SelectRootProps {
  children: ReactNode;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  className?: string;
}

export interface SelectTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}

export interface SelectValueProps {
  placeholder?: string;
  children?: ReactNode;
}

export type SelectPortalProps = PortalProps;

export interface SelectContentProps extends HTMLAttributes<HTMLDivElement> {
  asChild?: boolean;
  position?: 'inline' | 'popper';
  sideOffset?: number;
  align?: 'start' | 'end';
}

export interface SelectItemProps extends HTMLAttributes<HTMLDivElement> {
  value: string;
  label?: string;
  disabled?: boolean;
  asChild?: boolean;
}
