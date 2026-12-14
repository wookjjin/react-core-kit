'use client';

import {
  useCallback,
  useId,
  useMemo,
  useRef,
} from 'react';
import type { ButtonHTMLAttributes, CSSProperties, HTMLAttributes } from 'react';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { useControllableState } from '@headless/ui/shared/useControllableState';
import { useDismissableLayer } from '@headless/ui/shared/useDismissableLayer';
import { useFloatingPosition } from '@headless/ui/shared/useFloatingPosition';
import type {
  UsePopoverOptions,
  UsePopoverReturn,
} from './popover.types';

/** Headless Popover hook providing controllable state, dismiss layer, and clamped fixed positioning. */
export function usePopover({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  side = 'bottom',
  align = 'start',
  sideOffset = 6,
}: UsePopoverOptions = {}): UsePopoverReturn {
  const baseId = useId();
  const contentId = `${baseId}-popover`;
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const ignoreRefs = useMemo(() => [triggerRef], []);

  const [open, setOpen] = useControllableState<boolean>({
    prop: openProp,
    defaultProp: defaultOpen,
    onChange: onOpenChange,
  });

  useDismissableLayer({
    enabled: open,
    containerRef: contentRef,
    ignoreRefs,
    onDismiss: () => setOpen(false),
  });

  const coords = useFloatingPosition({
    enabled: open,
    anchorRef: triggerRef,
    contentRef,
    side,
    align,
    sideOffset,
  });

  const getTriggerProps = useCallback(
    (userProps: ButtonHTMLAttributes<HTMLButtonElement> = {}) => ({
      ...userProps,
      type: 'button' as const,
      'aria-haspopup': 'dialog' as const,
      'aria-expanded': open,
      'aria-controls': contentId,
      'data-state': (open ? 'open' : 'closed') as 'open' | 'closed',
      onClick: composeEventHandlers(userProps.onClick, () => {
        setOpen(!open);
      }),
    }),
    [contentId, open, setOpen],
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
        role: userProps.role ?? ('dialog' as const),
        tabIndex: userProps.tabIndex ?? -1,
        'data-state': (open ? 'open' : 'closed') as 'open' | 'closed',
        'data-side': coords.side,
        'data-align': align,
        style,
      };
    },
    [align, contentId, coords.left, coords.side, coords.top, open],
  );

  const getCloseProps = useCallback(
    (userProps: ButtonHTMLAttributes<HTMLButtonElement> = {}) => ({
      ...userProps,
      type: 'button' as const,
      onClick: composeEventHandlers(userProps.onClick, () => {
        setOpen(false);
      }),
    }),
    [setOpen],
  );

  return {
    open,
    setOpen,
    resolvedSide: coords.side,
    triggerRef,
    contentRef,
    getTriggerProps,
    getContentProps,
    getCloseProps,
  };
}
