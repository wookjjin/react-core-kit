'use client';

import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode, RefObject } from 'react';
import type { PortalProps } from '@headless/ui/shared/Portal';

export interface UseAlertDialogOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  closeOnEscape?: boolean;
  closeOnOutsideClick?: boolean;
}

export interface UseAlertDialogReturn {
  open: boolean;
  setOpen: (next: boolean) => void;
  contentRef: RefObject<HTMLDivElement | null>;
  cancelRef: RefObject<HTMLButtonElement | null>;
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
    role: 'alertdialog';
    'aria-modal': true;
    'data-state': 'open' | 'closed';
  };
  getTitleProps: (props?: HTMLAttributes<HTMLHeadingElement>) => HTMLAttributes<HTMLHeadingElement>;
  getDescriptionProps: (
    props?: HTMLAttributes<HTMLParagraphElement>,
  ) => HTMLAttributes<HTMLParagraphElement>;
  getCancelProps: (
    props?: ButtonHTMLAttributes<HTMLButtonElement>,
  ) => ButtonHTMLAttributes<HTMLButtonElement> & {
    type: 'button';
  };
  getActionProps: (
    props?: ButtonHTMLAttributes<HTMLButtonElement>,
  ) => ButtonHTMLAttributes<HTMLButtonElement> & {
    type: 'button';
  };
}

export interface AlertDialogRootProps {
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  closeOnEscape?: boolean;
  closeOnOutsideClick?: boolean;
}

export interface AlertDialogTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}

export type AlertDialogPortalProps = PortalProps;

export interface AlertDialogOverlayProps extends HTMLAttributes<HTMLDivElement> {
  asChild?: boolean;
}

export interface AlertDialogContentProps extends HTMLAttributes<HTMLDivElement> {
  asChild?: boolean;
}

export interface AlertDialogTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  asChild?: boolean;
}

export interface AlertDialogDescriptionProps extends HTMLAttributes<HTMLParagraphElement> {
  asChild?: boolean;
}

export interface AlertDialogCancelProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}

export interface AlertDialogActionProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}
