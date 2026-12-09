'use client';

import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode, RefObject } from 'react';
import type { PortalProps } from '@headless/ui/shared/Portal';

export interface UseDialogOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  modal?: boolean;
  closeOnEscape?: boolean;
  closeOnOutsideClick?: boolean;
}

export interface UseDialogReturn {
  open: boolean;
  setOpen: (next: boolean) => void;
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

export interface DialogRootProps {
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  modal?: boolean;
  closeOnEscape?: boolean;
  closeOnOutsideClick?: boolean;
}

export interface DialogTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}

export type DialogPortalProps = PortalProps;

export interface DialogOverlayProps extends HTMLAttributes<HTMLDivElement> {
  asChild?: boolean;
}

export interface DialogContentProps extends HTMLAttributes<HTMLDivElement> {
  asChild?: boolean;
}

export interface DialogTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  asChild?: boolean;
}

export interface DialogDescriptionProps extends HTMLAttributes<HTMLParagraphElement> {
  asChild?: boolean;
}

export interface DialogCloseProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}
