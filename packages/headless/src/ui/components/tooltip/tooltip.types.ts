'use client';

import type { HTMLAttributes, ReactNode, Ref, RefObject } from 'react';
import type { PortalProps } from '@headless/ui/shared/Portal';
import type { FloatingAlign, FloatingSide } from '@headless/ui/shared/useFloatingPosition';

export type TooltipSide = FloatingSide;
export type TooltipAlign = FloatingAlign;

export interface UseTooltipOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  delayDuration?: number;
  disabled?: boolean;
  side?: TooltipSide;
  align?: TooltipAlign;
  sideOffset?: number;
}

export interface UseTooltipReturn {
  open: boolean;
  setOpen: (next: boolean) => void;
  contentId: string;
  resolvedSide: TooltipSide;
  triggerRef: RefObject<HTMLElement | null>;
  contentRef: RefObject<HTMLDivElement | null>;
  getTriggerProps: (props?: HTMLAttributes<HTMLElement>) => HTMLAttributes<HTMLElement> & {
    'aria-describedby'?: string;
    'data-state': 'open' | 'closed';
  };
  getContentProps: (props?: HTMLAttributes<HTMLDivElement>) => HTMLAttributes<HTMLDivElement> & {
    id: string;
    role: 'tooltip';
    'data-state': 'open' | 'closed';
    'data-side': TooltipSide;
    'data-align': TooltipAlign;
  };
}

export interface TooltipRootProps {
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  delayDuration?: number;
  disabled?: boolean;
}

export interface TooltipTriggerProps extends HTMLAttributes<HTMLElement> {
  asChild?: boolean;
  ref?: Ref<HTMLElement>;
}

export type TooltipPortalProps = PortalProps;

export interface TooltipContentProps extends HTMLAttributes<HTMLDivElement> {
  side?: TooltipSide;
  align?: TooltipAlign;
  sideOffset?: number;
  asChild?: boolean;
  ref?: Ref<HTMLDivElement>;
}
