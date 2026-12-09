'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type {
  CSSProperties,
  Dispatch,
  HTMLAttributes,
  KeyboardEvent,
  Ref,
  RefObject,
  SetStateAction,
} from 'react';
import { Portal } from '@headless/ui/shared/Portal';
import { Slot } from '@headless/ui/shared/Slot';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { composeRefs } from '@headless/ui/shared/composeRefs';
import { createStrictContext } from '@headless/ui/shared/createStrictContext';
import { useControllableState } from '@headless/ui/shared/useControllableState';
import { useDismissableLayer } from '@headless/ui/shared/useDismissableLayer';
import { computePopoverCoords } from '@headless/ui/components/popover/usePopover';
import type {
  DropdownMenuContentProps,
  DropdownMenuItemProps,
  DropdownMenuPortalProps,
  DropdownMenuRootProps,
  DropdownMenuSelectEvent,
  DropdownMenuSeparatorProps,
  DropdownMenuSide,
  DropdownMenuTriggerProps,
} from './dropdownMenu.types';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

interface RegisteredMenuItem {
  id: string;
  node: HTMLElement;
  disabled: boolean;
}

interface DropdownMenuContextValue {
  contentId: string;
  open: boolean;
  setOpen: (next: boolean) => void;
  highlightedId: string | null;
  setHighlightedId: Dispatch<SetStateAction<string | null>>;
  closeAndRestoreFocus: () => void;
  focusFirstOnOpenRef: RefObject<boolean>;
  triggerRef: RefObject<HTMLElement | null>;
  contentRef: RefObject<HTMLDivElement | null>;
  registerItem: (id: string, node: HTMLElement | null, disabled: boolean) => () => void;
  getEnabledItems: () => RegisteredMenuItem[];
}

const [DropdownMenuProvider, useDropdownMenuContext] =
  createStrictContext<DropdownMenuContextValue>('DropdownMenu.Root');

function sortByDomOrder(entries: RegisteredMenuItem[]): RegisteredMenuItem[] {
  return [...entries].sort((a, b) => {
    if (a.node === b.node) return 0;
    const pos = a.node.compareDocumentPosition(b.node);
    if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
    if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
    return 0;
  });
}

function DropdownMenuRoot({
  children,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
}: DropdownMenuRootProps) {
  const baseId = useId();
  const contentId = `${baseId}-menu`;
  const triggerRef = useRef<HTMLElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const focusFirstOnOpenRef = useRef<boolean>(false);
  const itemsRef = useRef<Map<string, RegisteredMenuItem>>(new Map());

  const [open, setOpen] = useControllableState<boolean>({
    prop: openProp,
    defaultProp: defaultOpen,
    onChange: onOpenChange,
  });
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setHighlightedId(null);
    }
  }, [open]);

  const closeAndRestoreFocus = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, [setOpen]);

  const registerItem = useCallback(
    (id: string, node: HTMLElement | null, disabled: boolean) => {
      if (!node) {
        return () => {};
      }
      itemsRef.current.set(id, { id, node, disabled });
      return () => {
        const current = itemsRef.current.get(id);
        if (current?.node === node) {
          itemsRef.current.delete(id);
        }
      };
    },
    [],
  );

  const getEnabledItems = useCallback(() => {
    return sortByDomOrder(Array.from(itemsRef.current.values()).filter((item) => !item.disabled));
  }, []);

  const contextValue = useMemo<DropdownMenuContextValue>(
    () => ({
      contentId,
      open,
      setOpen,
      highlightedId,
      setHighlightedId,
      closeAndRestoreFocus,
      focusFirstOnOpenRef,
      triggerRef,
      contentRef,
      registerItem,
      getEnabledItems,
    }),
    [closeAndRestoreFocus, contentId, getEnabledItems, highlightedId, open, registerItem, setOpen],
  );

  return <DropdownMenuProvider value={contextValue}>{children}</DropdownMenuProvider>;
}

function DropdownMenuTrigger({
  asChild = false,
  onClick,
  onKeyDown,
  children,
  ref,
  ...props
}: DropdownMenuTriggerProps) {
  const ctx = useDropdownMenuContext('DropdownMenu.Trigger');

  const triggerProps = {
    ...props,
    ref: composeRefs(ctx.triggerRef as RefObject<HTMLButtonElement | null>, ref),
    type: 'button' as const,
    'aria-haspopup': 'menu' as const,
    'aria-expanded': ctx.open,
    'aria-controls': ctx.contentId,
    'data-state': (ctx.open ? 'open' : 'closed') as 'open' | 'closed',
    onClick: composeEventHandlers(onClick, () => {
      ctx.focusFirstOnOpenRef.current = false;
      ctx.setOpen(!ctx.open);
    }),
    onKeyDown: composeEventHandlers(onKeyDown, (event: KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
        if (!ctx.open) {
          event.preventDefault();
          ctx.focusFirstOnOpenRef.current = true;
          ctx.setOpen(true);
        }
      }
    }),
  };

  if (asChild) {
    return (
      <Slot {...(triggerProps as HTMLAttributes<HTMLElement>)} ref={triggerProps.ref as Ref<HTMLElement>}>
        {children}
      </Slot>
    );
  }

  return <button {...triggerProps}>{children}</button>;
}

function DropdownMenuPortal({ children, container, disabled }: DropdownMenuPortalProps) {
  const ctx = useDropdownMenuContext('DropdownMenu.Portal');
  if (!ctx.open) {
    return null;
  }
  return (
    <Portal container={container} disabled={disabled}>
      {children}
    </Portal>
  );
}

function DropdownMenuContent({
  asChild = false,
  side = 'bottom',
  align = 'end',
  sideOffset = 6,
  style,
  onKeyDown,
  children,
  ref,
  ...props
}: DropdownMenuContentProps) {
  const ctx = useDropdownMenuContext('DropdownMenu.Content');
  const ignoreRefs = useMemo(() => [ctx.triggerRef], [ctx.triggerRef]);
  const [coords, setCoords] = useState<{ top: number; left: number; side: DropdownMenuSide }>({
    top: 0,
    left: 8,
    side,
  });

  useDismissableLayer({
    enabled: ctx.open,
    containerRef: ctx.contentRef,
    ignoreRefs,
    onDismiss: () => {
      const wasFocusInside = ctx.contentRef.current?.contains(document.activeElement) ?? false;
      ctx.setOpen(false);
      if (wasFocusInside) {
        ctx.triggerRef.current?.focus();
      }
    },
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

  const { open: menuOpen, focusFirstOnOpenRef, getEnabledItems, contentRef } = ctx;

  useEffect(() => {
    if (!menuOpen) return;

    if (focusFirstOnOpenRef.current) {
      focusFirstOnOpenRef.current = false;
      const first = getEnabledItems()[0];
      if (first) {
        first.node.focus();
        return;
      }
    }
    contentRef.current?.focus();
  }, [contentRef, focusFirstOnOpenRef, getEnabledItems, menuOpen]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      const enabled = ctx.getEnabledItems();
      if (enabled.length === 0) return;

      const active = document.activeElement as HTMLElement | null;
      let currentIndex = enabled.findIndex((item) => item.node === active);
      if (currentIndex === -1 && ctx.highlightedId !== null) {
        currentIndex = enabled.findIndex((item) => item.id === ctx.highlightedId);
      }

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        const nextIndex = currentIndex >= 0 ? (currentIndex + 1) % enabled.length : 0;
        enabled[nextIndex]?.node.focus();
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        const prevIndex =
          currentIndex >= 0 ? (currentIndex - 1 + enabled.length) % enabled.length : enabled.length - 1;
        enabled[prevIndex]?.node.focus();
      } else if (event.key === 'Home') {
        event.preventDefault();
        enabled[0]?.node.focus();
      } else if (event.key === 'End') {
        event.preventDefault();
        enabled[enabled.length - 1]?.node.focus();
      }
    },
    [ctx],
  );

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
    ref: composeRefs(ctx.contentRef, ref),
    id: ctx.contentId,
    role: 'menu' as const,
    'aria-orientation': 'vertical' as const,
    tabIndex: props.tabIndex ?? -1,
    'data-state': 'open' as const,
    'data-side': coords.side,
    'data-align': align,
    style: mergedStyle,
    onKeyDown: composeEventHandlers(onKeyDown, handleKeyDown),
  };

  if (asChild) {
    return (
      <Slot {...(contentProps as HTMLAttributes<HTMLElement>)} ref={contentProps.ref as Ref<HTMLElement>}>
        {children}
      </Slot>
    );
  }

  return <div {...contentProps}>{children}</div>;
}

function DropdownMenuItem({
  disabled = false,
  danger = false,
  onSelect,
  onClick,
  onKeyDown,
  onMouseEnter,
  onMouseLeave,
  onFocus,
  onBlur,
  asChild = false,
  children,
  ref,
  ...props
}: DropdownMenuItemProps) {
  const ctx = useDropdownMenuContext('DropdownMenu.Item');
  const { registerItem, setHighlightedId } = ctx;
  const itemId = useId();
  const localRef = useRef<HTMLDivElement | null>(null);
  const isHighlighted = !disabled && ctx.highlightedId === itemId;

  useEffect(
    () => registerItem(itemId, localRef.current, disabled),
    [disabled, itemId, registerItem],
  );

  const activate = useCallback(() => {
    if (disabled) return;
    const selectEvent: DropdownMenuSelectEvent = {
      defaultPrevented: false,
      preventDefault() {
        this.defaultPrevented = true;
      },
    };
    onSelect?.(selectEvent);
    if (!selectEvent.defaultPrevented) {
      ctx.closeAndRestoreFocus();
    }
  }, [ctx, disabled, onSelect]);

  const itemProps = {
    ...props,
    ref: composeRefs(localRef, ref),
    role: 'menuitem' as const,
    tabIndex: disabled ? undefined : -1,
    'aria-disabled': disabled ? true : undefined,
    'data-disabled': disabled ? '' : undefined,
    'data-danger': danger ? '' : undefined,
    'data-highlighted': isHighlighted ? '' : undefined,
    onClick: composeEventHandlers(onClick, () => {
      activate();
    }),
    onKeyDown: composeEventHandlers(onKeyDown, (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        activate();
      }
    }),
    onMouseEnter: composeEventHandlers(onMouseEnter, () => {
      if (!disabled) {
        setHighlightedId(itemId);
      }
    }),
    onMouseLeave: composeEventHandlers(onMouseLeave, () => {
      setHighlightedId((prev) => (prev === itemId ? null : prev));
    }),
    onFocus: composeEventHandlers(onFocus, () => {
      if (!disabled) {
        setHighlightedId(itemId);
      }
    }),
    onBlur: composeEventHandlers(onBlur, () => {
      setHighlightedId((prev) => (prev === itemId ? null : prev));
    }),
  };

  if (asChild) {
    return (
      <Slot {...(itemProps as HTMLAttributes<HTMLElement>)} ref={itemProps.ref as Ref<HTMLElement>}>
        {children}
      </Slot>
    );
  }

  return <div {...itemProps}>{children}</div>;
}

function DropdownMenuSeparator({ asChild = false, children, ...props }: DropdownMenuSeparatorProps) {
  useDropdownMenuContext('DropdownMenu.Separator');
  const separatorProps = {
    ...props,
    role: 'separator' as const,
  };

  if (asChild) {
    return <Slot {...(separatorProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }

  return <div {...separatorProps} />;
}

/** Unstyled Compound DropdownMenu primitives with Portal, arrow-key navigation, and focus restoration. */
export const DropdownMenu = {
  Root: DropdownMenuRoot,
  Trigger: DropdownMenuTrigger,
  Portal: DropdownMenuPortal,
  Content: DropdownMenuContent,
  Item: DropdownMenuItem,
  Separator: DropdownMenuSeparator,
};
