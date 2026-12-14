'use client';

import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode, Ref, RefObject } from 'react';
import type { PortalProps } from '@headless/ui/shared/Portal';
import type { FloatingAlign, FloatingSide } from '@headless/ui/shared/useFloatingPosition';

export type DropdownMenuSide = FloatingSide;
export type DropdownMenuAlign = FloatingAlign;

export interface UseDropdownMenuOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: DropdownMenuSide;
  align?: DropdownMenuAlign;
  sideOffset?: number;
}

export interface UseDropdownMenuReturn {
  open: boolean;
  setOpen: (next: boolean) => void;
  resolvedSide: DropdownMenuSide;
  triggerRef: RefObject<HTMLButtonElement | null>;
  contentRef: RefObject<HTMLDivElement | null>;
  getTriggerProps: (
    props?: ButtonHTMLAttributes<HTMLButtonElement>,
  ) => ButtonHTMLAttributes<HTMLButtonElement> & {
    type: 'button';
    'aria-haspopup': 'menu';
    'aria-expanded': boolean;
    'aria-controls': string;
    'data-state': 'open' | 'closed';
  };
  getContentProps: (
    props?: HTMLAttributes<HTMLDivElement>,
  ) => HTMLAttributes<HTMLDivElement> & {
    id: string;
    role: 'menu';
    'aria-orientation': 'vertical';
    tabIndex: number;
    'data-state': 'open' | 'closed';
    'data-side': DropdownMenuSide;
    'data-align': DropdownMenuAlign;
  };
}

export interface DropdownMenuRootProps {
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export interface DropdownMenuTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

export type DropdownMenuPortalProps = PortalProps;

export interface DropdownMenuContentProps extends HTMLAttributes<HTMLDivElement> {
  side?: DropdownMenuSide;
  align?: DropdownMenuAlign;
  sideOffset?: number;
  asChild?: boolean;
  ref?: Ref<HTMLDivElement>;
}

export interface DropdownMenuSelectEvent {
  defaultPrevented: boolean;
  preventDefault: () => void;
}

export interface DropdownMenuItemProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect'> {
  disabled?: boolean;
  danger?: boolean;
  onSelect?: (event: DropdownMenuSelectEvent) => void;
  asChild?: boolean;
  ref?: Ref<HTMLDivElement>;
}

export interface DropdownMenuSeparatorProps extends HTMLAttributes<HTMLDivElement> {
  asChild?: boolean;
}
