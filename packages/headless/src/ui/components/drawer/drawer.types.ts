'use client';

import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode, RefObject } from 'react';
import type { PortalProps } from '@headless/ui/shared/Portal';

export type DrawerSide = 'right' | 'left' | 'top' | 'bottom';

export interface UseDrawerOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: DrawerSide;
  modal?: boolean;
  closeOnEscape?: boolean;
  closeOnOutsideClick?: boolean;
}

export interface UseDrawerReturn {
  open: boolean;
  setOpen: (next: boolean) => void;
  side: DrawerSide;
  contentRef: RefObject<HTMLDivElement | null>;
  titleId: string;
  descriptionId: string;
  getTriggerProps: (
    props?: ButtonHTMLAttributes<HTMLButtonElement>,
  ) => ButtonHTMLAttributes<HTMLButtonElement> & {
    type: 'button';
    'data-state': 'open' | 'closed';
  };
  getOverlayProps: (
    props?: HTMLAttributes<HTMLDivElement>,
  ) => HTMLAttributes<HTMLDivElement> & {
    'data-state': 'open' | 'closed';
  };
  getContentProps: (
    props?: HTMLAttributes<HTMLDivElement>,
  ) => HTMLAttributes<HTMLDivElement> & {
    role: 'dialog';
    'aria-modal': boolean;
    'data-state': 'open' | 'closed';
    'data-side': DrawerSide;
  };
  getTitleProps: (props?: HTMLAttributes<HTMLHeadingElement>) => HTMLAttributes<HTMLHeadingElement>;
  getDescriptionProps: (
    props?: HTMLAttributes<HTMLParagraphElement>,
  ) => HTMLAttributes<HTMLParagraphElement>;
  getCloseProps: (
    props?: ButtonHTMLAttributes<HTMLButtonElement>,
  ) => ButtonHTMLAttributes<HTMLButtonElement> & {
    type: 'button';
  };
}

export interface DrawerRootProps {
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: DrawerSide;
  modal?: boolean;
  closeOnEscape?: boolean;
  closeOnOutsideClick?: boolean;
}

export interface DrawerTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}

export type DrawerPortalProps = PortalProps;

export interface DrawerOverlayProps extends HTMLAttributes<HTMLDivElement> {
  asChild?: boolean;
}

export interface DrawerContentProps extends HTMLAttributes<HTMLDivElement> {
  asChild?: boolean;
  side?: DrawerSide;
}

export interface DrawerTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  asChild?: boolean;
}

export interface DrawerDescriptionProps extends HTMLAttributes<HTMLParagraphElement> {
  asChild?: boolean;
}

export interface DrawerCloseProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}
