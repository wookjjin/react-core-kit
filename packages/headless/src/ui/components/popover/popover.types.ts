'use client';

import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode, RefObject } from 'react';
import type { PortalProps } from '@headless/ui/shared/Portal';
import type { FloatingAlign, FloatingSide } from '@headless/ui/shared/useFloatingPosition';

export type PopoverSide = FloatingSide;
export type PopoverAlign = FloatingAlign;

export interface UsePopoverOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: PopoverSide;
  align?: PopoverAlign;
  sideOffset?: number;
}

export interface UsePopoverReturn {
  open: boolean;
  setOpen: (next: boolean) => void;
  resolvedSide: PopoverSide;
  triggerRef: RefObject<HTMLButtonElement | null>;
  contentRef: RefObject<HTMLDivElement | null>;
  getTriggerProps: (
    props?: ButtonHTMLAttributes<HTMLButtonElement>,
  ) => ButtonHTMLAttributes<HTMLButtonElement> & {
    type: 'button';
    'data-state': 'open' | 'closed';
  };
  getContentProps: (
    props?: HTMLAttributes<HTMLDivElement>,
  ) => HTMLAttributes<HTMLDivElement> & {
    'data-state': 'open' | 'closed';
    'data-side': PopoverSide;
    'data-align': PopoverAlign;
  };
  getCloseProps: (
    props?: ButtonHTMLAttributes<HTMLButtonElement>,
  ) => ButtonHTMLAttributes<HTMLButtonElement> & {
    type: 'button';
  };
}

export interface PopoverRootProps {
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export interface PopoverTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}

export type PopoverPortalProps = PortalProps;

export interface PopoverContentProps extends HTMLAttributes<HTMLDivElement> {
  asChild?: boolean;
  side?: PopoverSide;
  align?: PopoverAlign;
  sideOffset?: number;
}

export interface PopoverCloseProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}
