'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, HTMLAttributes, Ref, RefObject } from 'react';
import { Portal } from '@headless/ui/shared/Portal';
import { Slot } from '@headless/ui/shared/Slot';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { composeRefs } from '@headless/ui/shared/composeRefs';
import { createStrictContext } from '@headless/ui/shared/createStrictContext';
import { useControllableState } from '@headless/ui/shared/useControllableState';
import { computePopoverCoords } from '@headless/ui/components/popover/usePopover';
import type {
  TooltipContentProps,
  TooltipPortalProps,
  TooltipRootProps,
  TooltipSide,
  TooltipTriggerProps,
} from './tooltip.types';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

interface TooltipContextValue {
  contentId: string;
  open: boolean;
  disabled: boolean;
  openNow: () => void;
  openWithDelay: () => void;
  closeNow: () => void;
  triggerRef: RefObject<HTMLElement | null>;
  contentRef: RefObject<HTMLDivElement | null>;
}

const [TooltipProvider, useTooltipContext] =
  createStrictContext<TooltipContextValue>('Tooltip.Root');

function TooltipRoot({
  children,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  delayDuration = 250,
  disabled = false,
}: TooltipRootProps) {
  const baseId = useId();
  const contentId = `${baseId}-tooltip`;
  const triggerRef = useRef<HTMLElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [openState, setOpenState] = useControllableState<boolean>({
    prop: openProp,
    defaultProp: defaultOpen,
    onChange: onOpenChange,
  });

  const open = !disabled && openState;

  const clearPendingTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const openNow = useCallback(() => {
    clearPendingTimer();
    if (!disabled) {
      setOpenState(true);
    }
  }, [clearPendingTimer, disabled, setOpenState]);

  const openWithDelay = useCallback(() => {
    clearPendingTimer();
    if (disabled) return;
    if (delayDuration <= 0) {
      setOpenState(true);
      return;
    }
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      setOpenState(true);
    }, delayDuration);
  }, [clearPendingTimer, delayDuration, disabled, setOpenState]);

  const closeNow = useCallback(() => {
    clearPendingTimer();
    setOpenState(false);
  }, [clearPendingTimer, setOpenState]);

  useEffect(() => clearPendingTimer, [clearPendingTimer]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeNow();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [closeNow, open]);

  const contextValue = useMemo<TooltipContextValue>(
    () => ({
      contentId,
      open,
      disabled,
      openNow,
      openWithDelay,
      closeNow,
      triggerRef,
      contentRef,
    }),
    [closeNow, contentId, disabled, open, openNow, openWithDelay],
  );

  return <TooltipProvider value={contextValue}>{children}</TooltipProvider>;
}

function TooltipTrigger({
  asChild = false,
  onMouseEnter,
  onMouseLeave,
  onFocus,
  onBlur,
  children,
  ref,
  ...props
}: TooltipTriggerProps) {
  const ctx = useTooltipContext('Tooltip.Trigger');

  const triggerProps = {
    ...props,
    ref: composeRefs(ctx.triggerRef, ref),
    'aria-describedby': ctx.open ? ctx.contentId : props['aria-describedby'],
    'data-state': (ctx.open ? 'open' : 'closed') as 'open' | 'closed',
    onMouseEnter: composeEventHandlers(onMouseEnter, ctx.openWithDelay),
    onMouseLeave: composeEventHandlers(onMouseLeave, ctx.closeNow),
    onFocus: composeEventHandlers(onFocus, ctx.openNow),
    onBlur: composeEventHandlers(onBlur, ctx.closeNow),
  };

  if (asChild) {
    return <Slot {...triggerProps}>{children}</Slot>;
  }

  return (
    <button type="button" {...(triggerProps as HTMLAttributes<HTMLButtonElement>)} ref={triggerProps.ref as Ref<HTMLButtonElement>}>
      {children}
    </button>
  );
}

function TooltipPortal({ children, container, disabled }: TooltipPortalProps) {
  const ctx = useTooltipContext('Tooltip.Portal');
  if (!ctx.open || ctx.disabled) {
    return null;
  }
  return (
    <Portal container={container} disabled={disabled}>
      {children}
    </Portal>
  );
}

function TooltipContent({
  side = 'top',
  align = 'center',
  sideOffset = 6,
  asChild = false,
  style,
  children,
  ref,
  ...props
}: TooltipContentProps) {
  const ctx = useTooltipContext('Tooltip.Content');
  const [coords, setCoords] = useState<{ top: number; left: number; side: TooltipSide }>({
    top: 0,
    left: 8,
    side,
  });

  useIsomorphicLayoutEffect(() => {
    if (!ctx.open) return;

    const updatePosition = () => {
      const triggerEl = ctx.triggerRef.current;
      if (!triggerEl) return;
      const triggerRect = triggerEl.getBoundingClientRect();
      const contentEl = ctx.contentRef.current;
      const contentWidth = contentEl?.offsetWidth ?? 0;
      const contentHeight = contentEl?.offsetHeight ?? 0;

      setCoords(
        computePopoverCoords({
          triggerRect,
          contentWidth,
          contentHeight,
          preferredSide: side,
          align,
          sideOffset,
        }),
      );
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, { capture: true, passive: true });
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, { capture: true });
    };
  }, [align, ctx.contentRef, ctx.open, ctx.triggerRef, side, sideOffset]);

  if (!ctx.open || ctx.disabled) {
    return null;
  }

  const mergedStyle: CSSProperties = {
    position: 'fixed',
    top: coords.top,
    left: coords.left,
    ...style,
  };

  const contentProps = {
    ...props,
    ref: composeRefs(ctx.contentRef, ref),
    id: ctx.contentId,
    role: 'tooltip' as const,
    'data-state': 'open' as const,
    'data-side': coords.side,
    'data-align': align,
    style: mergedStyle,
  };

  if (asChild) {
    return (
      <Slot {...(contentProps as HTMLAttributes<HTMLElement>)} ref={contentProps.ref as Ref<HTMLElement>}>
        {children}
      </Slot>
    );
  }

  return <div {...contentProps}>{children}</div>;
}

/** Unstyled Compound Tooltip primitives with hover delay, focus triggers, Escape dismiss, and Portal positioning. */
export const Tooltip = {
  Root: TooltipRoot,
  Trigger: TooltipTrigger,
  Portal: TooltipPortal,
  Content: TooltipContent,
};
