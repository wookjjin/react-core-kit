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
import { computePopoverCoords } from '@headless/ui/components/popover/usePopover';
import type {
  DropdownMenuSide,
  UseDropdownMenuOptions,
  UseDropdownMenuReturn,
} from './dropdownMenu.types';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

interface MenuCoords {
  top: number;
  left: number;
  side: DropdownMenuSide;
}

/** Headless DropdownMenu hook providing controllable state, dismiss layer, and clamped fixed positioning. */
export function useDropdownMenu({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  side = 'bottom',
  align = 'end',
  sideOffset = 6,
}: UseDropdownMenuOptions = {}): UseDropdownMenuReturn {
  const baseId = useId();
  const contentId = `${baseId}-menu`;
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const ignoreRefs = useMemo(() => [triggerRef], []);

  const [open, setOpen] = useControllableState<boolean>({
    prop: openProp,
    defaultProp: defaultOpen,
    onChange: onOpenChange,
  });

  const [coords, setCoords] = useState<MenuCoords>({
    top: 0,
    left: 8,
    side,
  });

  useDismissableLayer({
    enabled: open,
    containerRef: contentRef,
    ignoreRefs,
    onDismiss: () => {
      const wasFocusInside = contentRef.current?.contains(document.activeElement) ?? false;
      setOpen(false);
      if (wasFocusInside) {
        triggerRef.current?.focus();
      }
    },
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
      'aria-haspopup': 'menu' as const,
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
        role: 'menu' as const,
        'aria-orientation': 'vertical' as const,
        tabIndex: userProps.tabIndex ?? -1,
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
    setOpen,
    resolvedSide: coords.side,
    triggerRef,
    contentRef,
    getTriggerProps,
    getContentProps,
  };
}
