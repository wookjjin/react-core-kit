'use client';

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, HTMLAttributes, RefObject } from 'react';
import { Portal } from '@headless/ui/shared/Portal';
import { Slot } from '@headless/ui/shared/Slot';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { composeRefs } from '@headless/ui/shared/composeRefs';
import { createStrictContext } from '@headless/ui/shared/createStrictContext';
import { useControllableState } from '@headless/ui/shared/useControllableState';
import { useDismissableLayer } from '@headless/ui/shared/useDismissableLayer';
import type {
  PopoverCloseProps,
  PopoverContentProps,
  PopoverPortalProps,
  PopoverRootProps,
  PopoverSide,
  PopoverTriggerProps,
} from './popover.types';
import { computePopoverCoords } from './usePopover';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

interface PopoverContextValue {
  contentId: string;
  open: boolean;
  setOpen: (next: boolean) => void;
  triggerRef: RefObject<HTMLElement | null>;
  contentRef: RefObject<HTMLDivElement | null>;
}

const [PopoverProvider, usePopoverContext] = createStrictContext<PopoverContextValue>('Popover.Root');

function PopoverRoot({
  children,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
}: PopoverRootProps) {
  const baseId = useId();
  const contentId = `${baseId}-popover`;
  const triggerRef = useRef<HTMLElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  const [open, setOpen] = useControllableState<boolean>({
    prop: openProp,
    defaultProp: defaultOpen,
    onChange: onOpenChange,
  });

  const contextValue = useMemo<PopoverContextValue>(
    () => ({
      contentId,
      open,
      setOpen,
      triggerRef,
      contentRef,
    }),
    [contentId, open, setOpen],
  );

  return <PopoverProvider value={contextValue}>{children}</PopoverProvider>;
}

function PopoverTrigger({ asChild = false, onClick, children, ...props }: PopoverTriggerProps) {
  const ctx = usePopoverContext('Popover.Trigger');

  const triggerProps = {
    ...props,
    ref: composeRefs(ctx.triggerRef as RefObject<HTMLButtonElement | null>),
    type: 'button' as const,
    'aria-haspopup': 'dialog' as const,
    'aria-expanded': ctx.open,
    'aria-controls': ctx.contentId,
    'data-state': (ctx.open ? 'open' : 'closed') as 'open' | 'closed',
    onClick: composeEventHandlers(onClick, () => {
      ctx.setOpen(!ctx.open);
    }),
  };

  if (asChild) {
    return <Slot {...(triggerProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }

  return <button {...triggerProps}>{children}</button>;
}

function PopoverPortal({ children, container, disabled }: PopoverPortalProps) {
  const ctx = usePopoverContext('Popover.Portal');
  if (!ctx.open) {
    return null;
  }
  return (
    <Portal container={container} disabled={disabled}>
      {children}
    </Portal>
  );
}

function PopoverContent({
  asChild = false,
  side = 'bottom',
  align = 'start',
  sideOffset = 6,
  style,
  children,
  ...props
}: PopoverContentProps) {
  const ctx = usePopoverContext('Popover.Content');
  const ignoreRefs = useMemo(() => [ctx.triggerRef], [ctx.triggerRef]);
  const [coords, setCoords] = useState<{ top: number; left: number; side: PopoverSide }>({
    top: 0,
    left: 8,
    side,
  });

  useDismissableLayer({
    enabled: ctx.open,
    containerRef: ctx.contentRef,
    ignoreRefs,
    onDismiss: () => ctx.setOpen(false),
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

  if (!ctx.open) {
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
    ref: composeRefs(ctx.contentRef),
    id: ctx.contentId,
    role: props.role ?? ('dialog' as const),
    tabIndex: props.tabIndex ?? -1,
    'data-state': 'open' as const,
    'data-side': coords.side,
    'data-align': align,
    style: mergedStyle,
  };

  if (asChild) {
    return <Slot {...(contentProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }

  return <div {...contentProps}>{children}</div>;
}

function PopoverClose({ asChild = false, onClick, children, ...props }: PopoverCloseProps) {
  const ctx = usePopoverContext('Popover.Close');

  const closeProps = {
    ...props,
    type: 'button' as const,
    onClick: composeEventHandlers(onClick, () => {
      ctx.setOpen(false);
    }),
  };

  if (asChild) {
    return <Slot {...(closeProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }

  return <button {...closeProps}>{children}</button>;
}

/** Unstyled Compound Popover primitives with Portal, DismissableLayer, and clamped fixed positioning. */
export const Popover = {
  Root: PopoverRoot,
  Trigger: PopoverTrigger,
  Portal: PopoverPortal,
  Content: PopoverContent,
  Close: PopoverClose,
};
