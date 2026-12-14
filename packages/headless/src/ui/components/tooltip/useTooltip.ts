'use client';

import {
  useCallback,
  useEffect,
  useId,
  useRef,
} from 'react';
import type { CSSProperties, HTMLAttributes } from 'react';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { useControllableState } from '@headless/ui/shared/useControllableState';
import { useFloatingPosition } from '@headless/ui/shared/useFloatingPosition';
import type { UseTooltipOptions, UseTooltipReturn } from './tooltip.types';

/** Headless Tooltip hook managing hover delay timers, focus visibility, Escape dismiss, and positioning. */
export function useTooltip({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  delayDuration = 250,
  disabled = false,
  side = 'top',
  align = 'center',
  sideOffset = 6,
}: UseTooltipOptions = {}): UseTooltipReturn {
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

  const coords = useFloatingPosition({
    enabled: open,
    anchorRef: triggerRef,
    contentRef,
    side,
    align,
    sideOffset,
  });

  const getTriggerProps = useCallback(
    (userProps: HTMLAttributes<HTMLElement> = {}) => ({
      ...userProps,
      'aria-describedby': open ? contentId : userProps['aria-describedby'],
      'data-state': (open ? 'open' : 'closed') as 'open' | 'closed',
      onMouseEnter: composeEventHandlers(userProps.onMouseEnter, openWithDelay),
      onMouseLeave: composeEventHandlers(userProps.onMouseLeave, closeNow),
      onFocus: composeEventHandlers(userProps.onFocus, openNow),
      onBlur: composeEventHandlers(userProps.onBlur, closeNow),
    }),
    [closeNow, contentId, open, openNow, openWithDelay],
  );

  const getContentProps = useCallback(
    (userProps: HTMLAttributes<HTMLDivElement> = {}) => {
      const style: CSSProperties = {
        position: 'fixed',
        top: coords.top,
        left: coords.left,
        ...userProps.style,
      };
      return {
        ...userProps,
        id: contentId,
        role: 'tooltip' as const,
        'data-state': (open ? 'open' : 'closed') as 'open' | 'closed',
        'data-side': coords.side,
        'data-align': align,
        style,
      };
    },
    [align, contentId, coords.left, coords.side, coords.top, open],
  );

  return {
    open,
    setOpen: setOpenState,
    contentId,
    resolvedSide: coords.side,
    triggerRef,
    contentRef,
    getTriggerProps,
    getContentProps,
  };
}
