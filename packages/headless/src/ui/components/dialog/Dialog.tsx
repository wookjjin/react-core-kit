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
  DialogCloseProps,
  DialogContentProps,
  DialogDescriptionProps,
  DialogOverlayProps,
  DialogPortalProps,
  DialogRootProps,
  DialogTitleProps,
  DialogTriggerProps,
} from './dialog.types';

interface DialogContextValue {
  contentId: string;
  titleId: string;
  descriptionId: string;
  open: boolean;
  setOpen: (next: boolean) => void;
  modal: boolean;
  closeOnEscape: boolean;
  closeOnOutsideClick: boolean;
  hasTitle: boolean;
  setHasTitle: (next: boolean) => void;
  hasDescription: boolean;
  setHasDescription: (next: boolean) => void;
  contentRef: RefObject<HTMLDivElement | null>;
}

const [DialogProvider, useDialogContext] = createStrictContext<DialogContextValue>('Dialog.Root');

function DialogRoot({
  children,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  modal = true,
  closeOnEscape = true,
  closeOnOutsideClick = true,
}: DialogRootProps) {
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

  const contextValue = useMemo<DialogContextValue>(
    () => ({
      contentId,
      titleId,
      descriptionId,
      open,
      setOpen,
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
      titleId,
    ],
  );

  return <DialogProvider value={contextValue}>{children}</DialogProvider>;
}

function DialogTrigger({ asChild = false, onClick, children, ...props }: DialogTriggerProps) {
  const ctx = useDialogContext('Dialog.Trigger');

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

function DialogPortal({ children, container, disabled }: DialogPortalProps) {
  const ctx = useDialogContext('Dialog.Portal');
  if (!ctx.open) {
    return null;
  }
  return (
    <Portal container={container} disabled={disabled}>
      {children}
    </Portal>
  );
}

function DialogOverlay({ asChild = false, children, ...props }: DialogOverlayProps) {
  const ctx = useDialogContext('Dialog.Overlay');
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

function DialogContent({ asChild = false, children, ...props }: DialogContentProps) {
  const ctx = useDialogContext('Dialog.Content');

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
  };

  if (asChild) {
    return <Slot {...(contentProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }

  return <div {...contentProps}>{children}</div>;
}

function DialogTitle({ asChild = false, children, ...props }: DialogTitleProps) {
  const ctx = useDialogContext('Dialog.Title');

  useEffect(() => {
    ctx.setHasTitle(true);
    return () => ctx.setHasTitle(false);
  }, [ctx]);

  const titleProps = {
    ...props,
    id: props.id ?? ctx.titleId,
  };

  if (asChild) {
    return <Slot {...titleProps}>{children}</Slot>;
  }

  return <h2 {...titleProps}>{children}</h2>;
}

function DialogDescription({ asChild = false, children, ...props }: DialogDescriptionProps) {
  const ctx = useDialogContext('Dialog.Description');

  useEffect(() => {
    ctx.setHasDescription(true);
    return () => ctx.setHasDescription(false);
  }, [ctx]);

  const descProps = {
    ...props,
    id: props.id ?? ctx.descriptionId,
  };

  if (asChild) {
    return <Slot {...descProps}>{children}</Slot>;
  }

  return <p {...descProps}>{children}</p>;
}

function DialogClose({ asChild = false, onClick, children, ...props }: DialogCloseProps) {
  const ctx = useDialogContext('Dialog.Close');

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

/** Unstyled Compound Dialog primitives with Portal, FocusTrap, DismissableLayer, and scroll lock. */
export const Dialog = {
  Root: DialogRoot,
  Trigger: DialogTrigger,
  Portal: DialogPortal,
  Overlay: DialogOverlay,
  Content: DialogContent,
  Title: DialogTitle,
  Description: DialogDescription,
  Close: DialogClose,
};
