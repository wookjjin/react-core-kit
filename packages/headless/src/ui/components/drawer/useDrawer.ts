'use client';

import { useCallback, useEffect, useId, useRef } from 'react';
import type { ButtonHTMLAttributes, HTMLAttributes } from 'react';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { useControllableState } from '@headless/ui/shared/useControllableState';
import { useDismissableLayer } from '@headless/ui/shared/useDismissableLayer';
import { useFocusTrap } from '@headless/ui/shared/useFocusTrap';
import type { UseDrawerOptions, UseDrawerReturn } from './drawer.types';

/** Headless Drawer hook providing edge positioning metadata, focus trap, scroll lock, and dismiss layer. */
export function useDrawer({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  side = 'right',
  modal = true,
  closeOnEscape = true,
  closeOnOutsideClick = true,
}: UseDrawerOptions = {}): UseDrawerReturn {
  const baseId = useId();
  const contentId = `${baseId}-content`;
  const titleId = `${baseId}-title`;
  const descriptionId = `${baseId}-description`;
  const contentRef = useRef<HTMLDivElement | null>(null);

  const [open, setOpen] = useControllableState<boolean>({
    prop: openProp,
    defaultProp: defaultOpen,
    onChange: onOpenChange,
  });

  useDismissableLayer({
    enabled: open,
    containerRef: contentRef,
    onDismiss: () => setOpen(false),
    onPointerDownOutside: (event) => {
      if (!closeOnOutsideClick) {
        event.preventDefault();
      }
    },
    onEscapeKeyDown: (event) => {
      if (!closeOnEscape) {
        event.preventDefault();
      }
    },
  });

  useFocusTrap({
    active: open && modal,
    containerRef: contentRef,
    autoFocus: true,
    restoreFocus: true,
  });

  useEffect(() => {
    if (!open || !modal) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [modal, open]);

  const getTriggerProps = useCallback(
    (userProps: ButtonHTMLAttributes<HTMLButtonElement> = {}) => ({
      ...userProps,
      type: 'button' as const,
      'aria-haspopup': 'dialog' as const,
      'aria-expanded': open,
      'aria-controls': contentId,
      'data-state': (open ? 'open' : 'closed') as 'open' | 'closed',
      onClick: composeEventHandlers(userProps.onClick, () => {
        setOpen(true);
      }),
    }),
    [contentId, open, setOpen],
  );

  const getOverlayProps = useCallback(
    (userProps: HTMLAttributes<HTMLDivElement> = {}) => ({
      ...userProps,
      'aria-hidden': true as const,
      'data-state': (open ? 'open' : 'closed') as 'open' | 'closed',
    }),
    [open],
  );

  const getContentProps = useCallback(
    (userProps: HTMLAttributes<HTMLDivElement> = {}) => ({
      ...userProps,
      id: contentId,
      role: 'dialog' as const,
      'aria-modal': modal,
      'aria-labelledby': userProps['aria-labelledby'] ?? titleId,
      'aria-describedby': userProps['aria-describedby'] ?? descriptionId,
      tabIndex: userProps.tabIndex ?? -1,
      'data-state': (open ? 'open' : 'closed') as 'open' | 'closed',
      'data-side': side,
    }),
    [contentId, descriptionId, modal, open, side, titleId],
  );

  const getTitleProps = useCallback(
    (userProps: HTMLAttributes<HTMLHeadingElement> = {}) => ({
      ...userProps,
      id: userProps.id ?? titleId,
    }),
    [titleId],
  );

  const getDescriptionProps = useCallback(
    (userProps: HTMLAttributes<HTMLParagraphElement> = {}) => ({
      ...userProps,
      id: userProps.id ?? descriptionId,
    }),
    [descriptionId],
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
    side,
    contentRef,
    titleId,
    descriptionId,
    getTriggerProps,
    getOverlayProps,
    getContentProps,
    getTitleProps,
    getDescriptionProps,
    getCloseProps,
  };
}
