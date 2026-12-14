'use client';

import { useId, useMemo, useRef } from 'react';
import type { CSSProperties, HTMLAttributes, RefObject } from 'react';
import { Portal } from '@headless/ui/shared/Portal';
import { Slot } from '@headless/ui/shared/Slot';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { composeRefs } from '@headless/ui/shared/composeRefs';
import { createStrictContext } from '@headless/ui/shared/createStrictContext';
import { useControllableState } from '@headless/ui/shared/useControllableState';
import { useDismissableLayer } from '@headless/ui/shared/useDismissableLayer';
import { useFloatingPosition } from '@headless/ui/shared/useFloatingPosition';
import type {
  PopoverCloseProps,
  PopoverContentProps,
  PopoverPortalProps,
  PopoverRootProps,
  PopoverTriggerProps,
} from './popover.types';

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

  useDismissableLayer({
    enabled: ctx.open,
    containerRef: ctx.contentRef,
    ignoreRefs,
    onDismiss: () => ctx.setOpen(false),
  });

  const coords = useFloatingPosition({
    enabled: ctx.open,
    anchorRef: ctx.triggerRef,
    contentRef: ctx.contentRef,
    side,
    align,
    sideOffset,
  });

  if (!ctx.open) {
    return null;
  }

  const mergedStyle: CSSProperties = {
    ...coords.style,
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
