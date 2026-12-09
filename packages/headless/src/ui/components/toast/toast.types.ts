'use client';

import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';

export type ToastVariant = 'info' | 'success' | 'warning' | 'danger';

export interface ToastActionConfig {
  label: string;
  onClick: () => void;
}

export interface ToastInput {
  id?: string;
  title?: ReactNode;
  description?: ReactNode;
  variant?: ToastVariant;
  duration?: number;
  action?: ToastActionConfig;
}

export interface ToastRecord {
  id: string;
  title?: ReactNode;
  description?: ReactNode;
  variant: ToastVariant;
  duration: number;
  action?: ToastActionConfig;
  createdAt: number;
}

export interface UseToastReturn {
  toasts: ReadonlyArray<ToastRecord>;
  toast: (input: ToastInput) => string;
  dismiss: (id: string) => void;
  dismissAll: () => void;
}

export interface ToastProviderProps {
  children: ReactNode;
  defaultDuration?: number;
  maxVisible?: number;
}

export interface ToastViewportProps extends HTMLAttributes<HTMLOListElement> {
  label?: string;
  portalContainer?: Element | null;
  disablePortal?: boolean;
}

export interface ToastRootProps extends HTMLAttributes<HTMLLIElement> {
  toastId: string;
  variant?: ToastVariant;
  duration?: number;
  onDismiss?: () => void;
  asChild?: boolean;
}

export interface ToastTitleProps extends HTMLAttributes<HTMLParagraphElement> {
  asChild?: boolean;
}

export interface ToastDescriptionProps extends HTMLAttributes<HTMLParagraphElement> {
  asChild?: boolean;
}

export interface ToastActionProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}

export interface ToastCloseProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}
