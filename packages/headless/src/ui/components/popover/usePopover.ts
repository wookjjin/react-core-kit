'use client';

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ButtonHTMLAttributes, CSSProperties, HTMLAttributes } from 'react';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { useControllableState } from '@headless/ui/shared/useControllableState';
import { useDismissableLayer } from '@headless/ui/shared/useDismissableLayer';
import type {
  PopoverAlign,
  PopoverSide,
  UsePopoverOptions,
  UsePopoverReturn,
} from './popover.types';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

interface PopoverCoords {
  top: number;
  left: number;
  side: PopoverSide;
}

export function computePopoverCoords(params: {
  triggerRect: DOMRect;
  contentWidth: number;
  contentHeight: number;
  preferredSide: PopoverSide;
  align: PopoverAlign;
  sideOffset: number;
}): PopoverCoords {
  const { triggerRect, contentWidth, contentHeight, preferredSide, align, sideOffset } = params;
  const spaceBelow = window.innerHeight - triggerRect.bottom;
  const spaceAbove = triggerRect.top;

  let side: PopoverSide = preferredSide;
  if (
    preferredSide === 'bottom' &&
    contentHeight > 0 &&
    spaceBelow < contentHeight + sideOffset &&
    spaceAbove > spaceBelow
  ) {
    side = 'top';
  } else if (
    preferredSide === 'top' &&
    contentHeight > 0 &&
    spaceAbove < contentHeight + sideOffset &&
    spaceBelow > spaceAbove
  ) {
    side = 'bottom';
  }

  const top =
    side === 'top'
      ? Math.max(8, triggerRect.top - contentHeight - sideOffset)
      : triggerRect.bottom + sideOffset;

  let rawLeft = triggerRect.left;
  if (align === 'end') {
    rawLeft = triggerRect.right - contentWidth;
  } else if (align === 'center') {
    rawLeft = triggerRect.left + triggerRect.width / 2 - contentWidth / 2;
  }

  const maxLeft = Math.max(8, window.innerWidth - contentWidth - 8);
  const left = Math.min(Math.max(8, rawLeft), maxLeft);

  return { top, left, side };
}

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

  const [coords, setCoords] = useState<PopoverCoords>({
    top: 0,
    left: 8,
    side,
  });

  useDismissableLayer({
    enabled: open,
    containerRef: contentRef,
    ignoreRefs,
    onDismiss: () => setOpen(false),
  });

  useIsomorphicLayoutEffect(() => {
    if (!open) return;

    const updatePosition = () => {
      const triggerEl = triggerRef.current;
      if (!triggerEl) return;
      const triggerRect = triggerEl.getBoundingClientRect();
      const contentEl = contentRef.current;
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
  }, [align, open, side, sideOffset]);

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
