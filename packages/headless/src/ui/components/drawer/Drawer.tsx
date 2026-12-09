'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { HTMLAttributes, RefObject } from 'react';
import { Portal } from '@headless/ui/shared/Portal';
import { Slot } from '@headless/ui/shared/Slot';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { composeRefs } from '@headless/ui/shared/composeRefs';
import { createStrictContext } from '@headless/ui/shared/createStrictContext';
import { useControllableState } from '@headless/ui/shared/useControllableState';
import { useDismissableLayer } from '@headless/ui/shared/useDismissableLayer';
import { useFocusTrap } from '@headless/ui/shared/useFocusTrap';
import type {
  DrawerCloseProps,
  DrawerContentProps,
  DrawerDescriptionProps,
  DrawerOverlayProps,
  DrawerPortalProps,
  DrawerRootProps,
  DrawerSide,
  DrawerTitleProps,
  DrawerTriggerProps,
} from './drawer.types';

interface DrawerContextValue {
  contentId: string;
  titleId: string;
  descriptionId: string;
  open: boolean;
  setOpen: (next: boolean) => void;
  side: DrawerSide;
  modal: boolean;
  closeOnEscape: boolean;
  closeOnOutsideClick: boolean;
  hasTitle: boolean;
  setHasTitle: (next: boolean) => void;
  hasDescription: boolean;
  setHasDescription: (next: boolean) => void;
  contentRef: RefObject<HTMLDivElement | null>;
}

const [DrawerProvider, useDrawerContext] = createStrictContext<DrawerContextValue>('Drawer.Root');

function DrawerRoot({
  children,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  side = 'right',
  modal = true,
  closeOnEscape = true,
  closeOnOutsideClick = true,
}: DrawerRootProps) {
  const baseId = useId();
  const contentId = `${baseId}-content`;
  const titleId = `${baseId}-title`;
  const descriptionId = `${baseId}-description`;
  const contentRef = useRef<HTMLDivElement | null>(null);

  const [hasTitle, setHasTitle] = useState(false);
  const [hasDescription, setHasDescription] = useState(false);

  const [open, setOpen] = useControllableState<boolean>({
    prop: openProp,
    defaultProp: defaultOpen,
    onChange: onOpenChange,
  });

  useEffect(() => {
    if (!open || !modal) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [modal, open]);

  const contextValue = useMemo<DrawerContextValue>(
    () => ({
      contentId,
      titleId,
      descriptionId,
      open,
      setOpen,
      side,
      modal,
      closeOnEscape,
      closeOnOutsideClick,
      hasTitle,
      setHasTitle,
      hasDescription,
      setHasDescription,
      contentRef,
    }),
    [
      closeOnEscape,
      closeOnOutsideClick,
      contentId,
      descriptionId,
      hasDescription,
      hasTitle,
      modal,
      open,
      setOpen,
      side,
      titleId,
    ],
  );

  return <DrawerProvider value={contextValue}>{children}</DrawerProvider>;
}

function DrawerTrigger({ asChild = false, onClick, children, ...props }: DrawerTriggerProps) {
  const ctx = useDrawerContext('Drawer.Trigger');

  const triggerProps = {
    ...props,
    type: 'button' as const,
    'aria-haspopup': 'dialog' as const,
    'aria-expanded': ctx.open,
    'aria-controls': ctx.contentId,
    'data-state': (ctx.open ? 'open' : 'closed') as 'open' | 'closed',
    onClick: composeEventHandlers(onClick, () => {
      ctx.setOpen(true);
    }),
  };

  if (asChild) {
    return <Slot {...(triggerProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }

  return <button {...triggerProps}>{children}</button>;
}

function DrawerPortal({ children, container, disabled }: DrawerPortalProps) {
  const ctx = useDrawerContext('Drawer.Portal');
  if (!ctx.open) {
    return null;
  }
  return (
    <Portal container={container} disabled={disabled}>
      {children}
    </Portal>
  );
}

function DrawerOverlay({ asChild = false, children, ...props }: DrawerOverlayProps) {
  const ctx = useDrawerContext('Drawer.Overlay');
  if (!ctx.open) {
    return null;
  }

  const overlayProps = {
    ...props,
    'aria-hidden': true as const,
    'data-state': 'open' as const,
  };

  if (asChild) {
    return <Slot {...overlayProps}>{children}</Slot>;
  }

  return <div {...overlayProps}>{children}</div>;
}

function DrawerContent({ asChild = false, side, children, ...props }: DrawerContentProps) {
  const ctx = useDrawerContext('Drawer.Content');
  const resolvedSide = side ?? ctx.side;

  useDismissableLayer({
    enabled: ctx.open,
    containerRef: ctx.contentRef,
    onDismiss: () => ctx.setOpen(false),
    onPointerDownOutside: (event) => {
      if (!ctx.closeOnOutsideClick) {
        event.preventDefault();
      }
    },
    onEscapeKeyDown: (event) => {
      if (!ctx.closeOnEscape) {
        event.preventDefault();
      }
    },
  });

  useFocusTrap({
    active: ctx.open && ctx.modal,
    containerRef: ctx.contentRef,
    autoFocus: true,
    restoreFocus: true,
  });

  if (!ctx.open) {
    return null;
  }

  const contentProps = {
    ...props,
    ref: composeRefs(ctx.contentRef),
    id: ctx.contentId,
    role: 'dialog' as const,
    'aria-modal': ctx.modal,
    'aria-labelledby': props['aria-labelledby'] ?? (ctx.hasTitle ? ctx.titleId : undefined),
    'aria-describedby':
      props['aria-describedby'] ?? (ctx.hasDescription ? ctx.descriptionId : undefined),
    tabIndex: props.tabIndex ?? -1,
    'data-state': 'open' as const,
    'data-side': resolvedSide,
  };

  if (asChild) {
    return <Slot {...(contentProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }

  return <div {...contentProps}>{children}</div>;
}

function DrawerTitle({ asChild = false, children, ...props }: DrawerTitleProps) {
  const { titleId, setHasTitle } = useDrawerContext('Drawer.Title');

  useEffect(() => {
    setHasTitle(true);
    return () => setHasTitle(false);
  }, [setHasTitle]);

  const titleProps = {
    ...props,
    id: props.id ?? titleId,
  };

  if (asChild) {
    return <Slot {...titleProps}>{children}</Slot>;
  }

  return <h2 {...titleProps}>{children}</h2>;
}

function DrawerDescription({ asChild = false, children, ...props }: DrawerDescriptionProps) {
  const { descriptionId, setHasDescription } = useDrawerContext('Drawer.Description');

  useEffect(() => {
    setHasDescription(true);
    return () => setHasDescription(false);
  }, [setHasDescription]);

  const descProps = {
    ...props,
    id: props.id ?? descriptionId,
  };

  if (asChild) {
    return <Slot {...descProps}>{children}</Slot>;
  }

  return <p {...descProps}>{children}</p>;
}

function DrawerClose({ asChild = false, onClick, children, ...props }: DrawerCloseProps) {
  const ctx = useDrawerContext('Drawer.Close');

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

/** Unstyled Slide-over Drawer primitives reusing Portal, FocusTrap, DismissableLayer, and scroll lock. */
export const Drawer = {
  Root: DrawerRoot,
  Trigger: DrawerTrigger,
  Portal: DrawerPortal,
  Overlay: DrawerOverlay,
  Content: DrawerContent,
  Title: DrawerTitle,
  Description: DrawerDescription,
  Close: DrawerClose,
};
