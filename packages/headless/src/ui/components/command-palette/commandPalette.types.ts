'use client';

import type { HTMLAttributes, InputHTMLAttributes, ReactNode, RefObject } from 'react';
import type { PortalProps } from '@headless/ui/shared/Portal';

export interface HeadlessCommandItem {
  value: string;
  label: string;
  keywords?: ReadonlyArray<string>;
  group?: string;
  disabled?: boolean;
  onSelect?: () => void;
}

export type CommandFilterFn = (item: HeadlessCommandItem, query: string) => boolean;

export interface UseCommandPaletteOptions {
  items: ReadonlyArray<HeadlessCommandItem>;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  enableShortcut?: boolean;
  shortcutKey?: string;
  filter?: CommandFilterFn;
}

export interface UseCommandPaletteReturn {
  open: boolean;
  setOpen: (next: boolean) => void;
  query: string;
  setQuery: (next: string) => void;
  filteredItems: ReadonlyArray<HeadlessCommandItem>;
  highlightedIndex: number;
  setHighlightedIndex: (index: number) => void;
  contentRef: RefObject<HTMLDivElement | null>;
  inputRef: RefObject<HTMLInputElement | null>;
  selectItem: (item: HeadlessCommandItem) => void;
  getInputProps: (
    props?: InputHTMLAttributes<HTMLInputElement>,
  ) => InputHTMLAttributes<HTMLInputElement> & {
    role: 'combobox';
    'aria-expanded': boolean;
    'aria-autocomplete': 'list';
  };
  getListProps: (props?: HTMLAttributes<HTMLDivElement>) => HTMLAttributes<HTMLDivElement> & {
    role: 'listbox';
  };
  getItemProps: (
    item: HeadlessCommandItem,
    index: number,
    props?: HTMLAttributes<HTMLDivElement>,
  ) => HTMLAttributes<HTMLDivElement> & {
    role: 'option';
    'aria-selected': boolean;
    'data-highlighted'?: '';
    'data-disabled'?: '';
  };
}

export interface CommandPaletteRootProps {
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  enableShortcut?: boolean;
  shortcutKey?: string;
  filter?: CommandFilterFn;
}

export type CommandPalettePortalProps = PortalProps;

export interface CommandPaletteOverlayProps extends HTMLAttributes<HTMLDivElement> {
  asChild?: boolean;
}

export interface CommandPaletteContentProps extends HTMLAttributes<HTMLDivElement> {
  asChild?: boolean;
}

export interface CommandPaletteInputProps extends InputHTMLAttributes<HTMLInputElement> {
  asChild?: boolean;
}

export interface CommandPaletteListProps extends HTMLAttributes<HTMLDivElement> {
  asChild?: boolean;
}

export interface CommandPaletteGroupProps extends HTMLAttributes<HTMLDivElement> {
  heading?: ReactNode;
  name?: string;
}

export interface CommandPaletteItemProps extends HTMLAttributes<HTMLDivElement> {
  value: string;
  label?: string;
  keywords?: ReadonlyArray<string>;
  group?: string;
  disabled?: boolean;
  onSelect?: () => void;
  asChild?: boolean;
}

export interface CommandPaletteEmptyProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}
