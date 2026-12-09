'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { HTMLAttributes } from 'react';
import { Portal } from '@headless/ui/shared/Portal';
import { Slot } from '@headless/ui/shared/Slot';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { createStrictContext } from '@headless/ui/shared/createStrictContext';
import type {
  ToastActionProps,
  ToastCloseProps,
  ToastDescriptionProps,
  ToastInput,
  ToastProviderProps,
  ToastRecord,
  ToastRootProps,
  ToastTitleProps,
  ToastViewportProps,
  UseToastReturn,
} from './toast.types';
import { ToastContextProvider, useToastContext } from './useToast';

interface ToastItemContextValue {
  dismiss: () => void;
}

const [ToastItemProvider, useToastItemContext] =
  createStrictContext<ToastItemContextValue>('Toast.Root');

function ToastProvider({
  children,
  defaultDuration = 4000,
  maxVisible = 3,
}: ToastProviderProps) {
  const idCounterRef = useRef(0);
  const [toasts, setToasts] = useState<ToastRecord[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const dismissAll = useCallback(() => {
    setToasts([]);
  }, []);

  const toast = useCallback(
    (input: ToastInput) => {
      const id = input.id ?? `toast-${++idCounterRef.current}`;
      const record: ToastRecord = {
        id,
        title: input.title,
        description: input.description,
        variant: input.variant ?? 'info',
        duration: input.duration ?? defaultDuration,
        action: input.action,
        createdAt: Date.now(),
      };

      setToasts((prev) => {
        const filtered = prev.filter((item) => item.id !== id);
        const next = [...filtered, record];
        return next.length > maxVisible ? next.slice(next.length - maxVisible) : next;
      });

      return id;
    },
    [defaultDuration, maxVisible],
  );

  useEffect(() => {
    if (toasts.length === 0) return;

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const latest = toasts[toasts.length - 1];
      if (latest) {
        dismiss(latest.id);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [dismiss, toasts]);

  const contextValue = useMemo<UseToastReturn>(
    () => ({
      toasts,
      toast,
      dismiss,
      dismissAll,
    }),
    [dismiss, dismissAll, toast, toasts],
  );

  return <ToastContextProvider value={contextValue}>{children}</ToastContextProvider>;
}

function ToastViewport({
  label = '알림',
  portalContainer,
  disablePortal = false,
  children,
  ...props
}: ToastViewportProps) {
  useToastContext('Toast.Viewport');

  return (
    <Portal container={portalContainer} disabled={disablePortal}>
      <ol role="region" aria-label={label} data-toast-viewport="" {...props}>
        {children}
      </ol>
    </Portal>
  );
}

function ToastRoot({
  toastId,
  variant = 'info',
  duration = 4000,
  onDismiss,
  asChild = false,
  onMouseEnter,
  onMouseLeave,
  onFocus,
  onBlur,
  children,
  ...props
}: ToastRootProps) {
  const ctx = useToastContext('Toast.Root');
  const remainingRef = useRef<number>(duration);
  const startedAtRef = useRef<number>(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pausedRef = useRef<boolean>(false);

  const handleDismiss = useCallback(() => {
    if (onDismiss) {
      onDismiss();
    } else {
      ctx.dismiss(toastId);
    }
  }, [ctx, onDismiss, toastId]);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startTimer = useCallback(() => {
    clearTimer();
    if (pausedRef.current || remainingRef.current <= 0) return;
    startedAtRef.current = Date.now();
    timerRef.current = setTimeout(handleDismiss, remainingRef.current);
  }, [clearTimer, handleDismiss]);

  const pauseTimer = useCallback(() => {
    if (pausedRef.current) return;
    pausedRef.current = true;
    if (timerRef.current !== null) {
      const elapsed = Date.now() - startedAtRef.current;
      remainingRef.current = Math.max(0, remainingRef.current - elapsed);
      clearTimer();
    }
  }, [clearTimer]);

  const resumeTimer = useCallback(() => {
    if (!pausedRef.current) return;
    pausedRef.current = false;
    startTimer();
  }, [startTimer]);

  useEffect(() => {
    remainingRef.current = duration;
    pausedRef.current = false;
    startTimer();
    return () => {
      clearTimer();
    };
  }, [clearTimer, duration, startTimer, toastId]);

  const itemContextValue = useMemo<ToastItemContextValue>(
    () => ({ dismiss: handleDismiss }),
    [handleDismiss],
  );

  const rootProps = {
    ...props,
    role: props.role ?? (variant === 'danger' ? 'alert' : 'status'),
    'aria-live': props['aria-live'] ?? (variant === 'danger' ? ('assertive' as const) : ('polite' as const)),
    'aria-atomic': true,
    'data-state': 'open' as const,
    'data-variant': variant,
    onMouseEnter: composeEventHandlers(onMouseEnter, () => {
      pauseTimer();
    }),
    onMouseLeave: composeEventHandlers(onMouseLeave, () => {
      resumeTimer();
    }),
    onFocus: composeEventHandlers(onFocus, () => {
      pauseTimer();
    }),
    onBlur: composeEventHandlers(onBlur, () => {
      resumeTimer();
    }),
  };

  return (
    <ToastItemProvider value={itemContextValue}>
      {asChild ? (
        <Slot {...(rootProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>
      ) : (
        <li {...rootProps}>{children}</li>
      )}
    </ToastItemProvider>
  );
}

function ToastTitle({ asChild = false, children, ...props }: ToastTitleProps) {
  useToastItemContext('Toast.Title');
  if (asChild) {
    return <Slot {...(props as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }
  return <p {...props}>{children}</p>;
}

function ToastDescription({ asChild = false, children, ...props }: ToastDescriptionProps) {
  useToastItemContext('Toast.Description');
  if (asChild) {
    return <Slot {...(props as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }
  return <p {...props}>{children}</p>;
}

function ToastAction({ asChild = false, onClick, children, ...props }: ToastActionProps) {
  const ctx = useToastItemContext('Toast.Action');
  const actionProps = {
    ...props,
    type: 'button' as const,
    onClick: composeEventHandlers(onClick, () => {
      ctx.dismiss();
    }),
  };

  if (asChild) {
    return <Slot {...(actionProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }
  return <button {...actionProps}>{children}</button>;
}

function ToastClose({ asChild = false, onClick, children, ...props }: ToastCloseProps) {
  const ctx = useToastItemContext('Toast.Close');
  const closeProps = {
    ...props,
    type: 'button' as const,
    onClick: composeEventHandlers(onClick, () => {
      ctx.dismiss();
    }),
  };

  if (asChild) {
    return <Slot {...(closeProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }
  return <button {...closeProps}>{children}</button>;
}

/** Unstyled Compound Toast primitives with queue limiting, hover pause, Escape dismiss, and ARIA live regions. */
export const Toast = {
  Provider: ToastProvider,
  Viewport: ToastViewport,
  Root: ToastRoot,
  Title: ToastTitle,
  Description: ToastDescription,
  Action: ToastAction,
  Close: ToastClose,
};
