'use client';

import type { ReactNode } from 'react';
import { ToastProvider, Toaster } from '@repo/core/ui';

export interface AppToasterProps {
  children: ReactNode;
}

/** Client boundary mounting global ToastProvider and floating Toaster while keeping layout.tsx RSC-safe. */
export function AppToaster({ children }: AppToasterProps) {
  return (
    <ToastProvider defaultDuration={4000} maxVisible={3}>
      {children}
      <Toaster />
    </ToastProvider>
  );
}
