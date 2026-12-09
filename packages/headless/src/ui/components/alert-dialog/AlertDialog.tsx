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
  AlertDialogActionProps,
  AlertDialogCancelProps,
  AlertDialogContentProps,
  AlertDialogDescriptionProps,
  AlertDialogOverlayProps,
  AlertDialogPortalProps,
  AlertDialogRootProps,
  AlertDialogTitleProps,
  AlertDialogTriggerProps,
} from './alertDialog.types';

interface AlertDialogContextValue {
  contentId: string;
  titleId: string;
  descriptionId: string;
  open: boolean;
  setOpen: (next: boolean) => void;
  closeOnEscape: boolean;
  closeOnOutsideClick: boolean;
  hasTitle: boolean;
  setHasTitle: (next: boolean) => void;
  hasDescription: boolean;
  setHasDescription: (next: boolean) => void;
  contentRef: RefObject<HTMLDivElement | null>;
  cancelRef: RefObject<HTMLButtonElement | null>;
}

const [AlertDialogProvider, useAlertDialogContext] =
  createStrictContext<AlertDialogContextValue>('AlertDialog.Root');

function AlertDialogRoot({
  children,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  closeOnEscape = true,
  closeOnOutsideClick = false,
}: AlertDialogRootProps) {
  const baseId = useId();
  const contentId = `${baseId}-content`;
  const titleId = `${baseId}-title`;
  const descriptionId = `${baseId}-description`;
  const contentRef = useRef<HTMLDivElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);

  const [hasTitle, setHasTitle] = useState(false);
  const [hasDescription, setHasDescription] = useState(false);

  const [open, setOpen] = useControllableState<boolean>({
    prop: openProp,
    defaultProp: defaultOpen,
    onChange: onOpenChange,
  });

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const contextValue = useMemo<AlertDialogContextValue>(
    () => ({
      contentId,
      titleId,
      descriptionId,
      open,
      setOpen,
      closeOnEscape,
      closeOnOutsideClick,
      hasTitle,
      setHasTitle,
      hasDescription,
      setHasDescription,
      contentRef,
      cancelRef,
    }),
    [
      closeOnEscape,
      closeOnOutsideClick,
      contentId,
      descriptionId,
      hasDescription,
      hasTitle,
      open,
      setOpen,
      titleId,
    ],
  );

  return <AlertDialogProvider value={contextValue}>{children}</AlertDialogProvider>;
}

function AlertDialogTrigger({
  asChild = false,
  onClick,
  children,
  ...props
}: AlertDialogTriggerProps) {
  const ctx = useAlertDialogContext('AlertDialog.Trigger');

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

function AlertDialogPortal({ children, container, disabled }: AlertDialogPortalProps) {
  const ctx = useAlertDialogContext('AlertDialog.Portal');
  if (!ctx.open) {
    return null;
  }
  return (
    <Portal container={container} disabled={disabled}>
      {children}
    </Portal>
  );
}

function AlertDialogOverlay({ asChild = false, children, ...props }: AlertDialogOverlayProps) {
  const ctx = useAlertDialogContext('AlertDialog.Overlay');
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

function AlertDialogContent({ asChild = false, children, ...props }: AlertDialogContentProps) {
  const ctx = useAlertDialogContext('AlertDialog.Content');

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
    active: ctx.open,
    containerRef: ctx.contentRef,
    autoFocus: true,
    restoreFocus: true,
    initialFocusRef: ctx.cancelRef,
  });

  if (!ctx.open) {
    return null;
  }

  const contentProps = {
    ...props,
    ref: composeRefs(ctx.contentRef),
    id: ctx.contentId,
    role: 'alertdialog' as const,
    'aria-modal': true as const,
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

function AlertDialogTitle({ asChild = false, children, ...props }: AlertDialogTitleProps) {
  const { titleId, setHasTitle } = useAlertDialogContext('AlertDialog.Title');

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

function AlertDialogDescription({
  asChild = false,
  children,
  ...props
}: AlertDialogDescriptionProps) {
  const { descriptionId, setHasDescription } = useAlertDialogContext('AlertDialog.Description');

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

function AlertDialogCancel({ asChild = false, onClick, children, ...props }: AlertDialogCancelProps) {
  const ctx = useAlertDialogContext('AlertDialog.Cancel');

  const cancelProps = {
    ...props,
    ref: composeRefs(ctx.cancelRef),
    type: 'button' as const,
    onClick: composeEventHandlers(onClick, () => {
      ctx.setOpen(false);
    }),
  };

  if (asChild) {
    return <Slot {...(cancelProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }

  return <button {...cancelProps}>{children}</button>;
}

function AlertDialogAction({ asChild = false, onClick, children, ...props }: AlertDialogActionProps) {
  const ctx = useAlertDialogContext('AlertDialog.Action');

  const actionProps = {
    ...props,
    type: 'button' as const,
    onClick: composeEventHandlers(onClick, () => {
      ctx.setOpen(false);
    }),
  };

  if (asChild) {
    return <Slot {...(actionProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }

  return <button {...actionProps}>{children}</button>;
}

/**
 * Unstyled AlertDialog primitives requiring explicit confirmation (`role="alertdialog"`,
 * blocked outside click by default, and initial focus on Cancel).
 */
export const AlertDialog = {
  Root: AlertDialogRoot,
  Trigger: AlertDialogTrigger,
  Portal: AlertDialogPortal,
  Overlay: AlertDialogOverlay,
  Content: AlertDialogContent,
  Title: AlertDialogTitle,
  Description: AlertDialogDescription,
  Cancel: AlertDialogCancel,
  Action: AlertDialogAction,
};
