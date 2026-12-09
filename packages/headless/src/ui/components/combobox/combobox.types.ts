'use client';

import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  RefObject,
} from 'react';
import type { PortalProps } from '@headless/ui/shared/Portal';

export interface HeadlessComboboxOption<T extends string = string> {
  value: T;
  label: string;
  disabled?: boolean;
}

export type ComboboxFilterFn = (optionLabel: string, query: string, optionValue: string) => boolean;

export interface UseComboboxOptions<T extends string = string> {
  options: ReadonlyArray<HeadlessComboboxOption<T>>;
  multiple?: boolean;
  value?: T | ReadonlyArray<T>;
  defaultValue?: T | ReadonlyArray<T>;
  onValueChange?: (value: T | T[]) => void;
  inputValue?: string;
  defaultInputValue?: string;
  onInputValueChange?: (inputValue: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  closeOnSelect?: boolean;
  filter?: ComboboxFilterFn;
  ignoreRefs?: ReadonlyArray<RefObject<HTMLElement | null>>;
}

export interface UseComboboxReturn<T extends string = string> {
  open: boolean;
  setOpen: (next: boolean) => void;
  inputValue: string;
  setInputValue: (next: string) => void;
  selectedValues: T[];
  filteredOptions: ReadonlyArray<HeadlessComboboxOption<T>>;
  highlightedIndex: number;
  setHighlightedIndex: (index: number) => void;
  containerRef: RefObject<HTMLDivElement | null>;
  inputRef: RefObject<HTMLInputElement | null>;
  selectValue: (value: T) => void;
  getInputProps: (
    props?: InputHTMLAttributes<HTMLInputElement>,
  ) => InputHTMLAttributes<HTMLInputElement> & {
    role: 'combobox';
    'aria-expanded': boolean;
    'aria-autocomplete': 'list';
    'data-state': 'open' | 'closed';
  };
  getTriggerProps: (
    props?: ButtonHTMLAttributes<HTMLButtonElement>,
  ) => ButtonHTMLAttributes<HTMLButtonElement> & {
    type: 'button';
    disabled: boolean;
    'data-state': 'open' | 'closed';
  };
  getListboxProps: (
    props?: HTMLAttributes<HTMLDivElement>,
  ) => HTMLAttributes<HTMLDivElement> & {
    role: 'listbox';
    'data-state': 'open' | 'closed';
  };
  getOptionProps: (
    option: HeadlessComboboxOption<T>,
    index: number,
    props?: HTMLAttributes<HTMLDivElement>,
  ) => HTMLAttributes<HTMLDivElement> & {
    role: 'option';
    'aria-selected': boolean;
    'data-selected'?: '';
    'data-highlighted'?: '';
    'data-disabled'?: '';
  };
}

export interface ComboboxRootProps {
  children: ReactNode;
  multiple?: boolean;
  value?: string | ReadonlyArray<string>;
  defaultValue?: string | ReadonlyArray<string>;
  onValueChange?: (value: string | string[]) => void;
  inputValue?: string;
  defaultInputValue?: string;
  onInputValueChange?: (inputValue: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  closeOnSelect?: boolean;
  filter?: ComboboxFilterFn;
  className?: string;
}

export interface ComboboxInputProps extends InputHTMLAttributes<HTMLInputElement> {
  asChild?: boolean;
}

export interface ComboboxTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}

export type ComboboxPortalProps = PortalProps;

export interface ComboboxContentProps extends HTMLAttributes<HTMLDivElement> {
  asChild?: boolean;
  position?: 'inline' | 'popper';
  sideOffset?: number;
  align?: 'start' | 'end';
}

export interface ComboboxItemProps extends HTMLAttributes<HTMLDivElement> {
  value: string;
  label?: string;
  disabled?: boolean;
  asChild?: boolean;
}

export interface ComboboxEmptyProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}
