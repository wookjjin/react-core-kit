'use client';

import { createStrictContext } from '@headless/ui/shared/createStrictContext';
import type { UseToastReturn } from './toast.types';

export const [ToastContextProvider, useToastContext] =
  createStrictContext<UseToastReturn>('Toast.Provider');

/** Accesses active toasts and dispatch/dismiss helpers inside <Toast.Provider>. */
export function useToast(): UseToastReturn {
  return useToastContext('useToast');
}
