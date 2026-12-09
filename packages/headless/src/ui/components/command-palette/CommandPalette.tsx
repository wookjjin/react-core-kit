'use client';

import {
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ChangeEvent, HTMLAttributes, KeyboardEvent, RefObject } from 'react';
import { Portal } from '@headless/ui/shared/Portal';
import { Slot } from '@headless/ui/shared/Slot';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { composeRefs } from '@headless/ui/shared/composeRefs';
import { createStrictContext } from '@headless/ui/shared/createStrictContext';
import { useControllableState } from '@headless/ui/shared/useControllableState';
import { useDismissableLayer } from '@headless/ui/shared/useDismissableLayer';
import { useFocusTrap } from '@headless/ui/shared/useFocusTrap';
import type {
  CommandPaletteContentProps,
  CommandPaletteEmptyProps,
  CommandPaletteGroupProps,
  CommandPaletteInputProps,
  CommandPaletteItemProps,
  CommandPaletteListProps,
  CommandPaletteOverlayProps,
  CommandPalettePortalProps,
  CommandPaletteRootProps,
} from './commandPalette.types';
import { defaultCommandFilter } from './useCommandPalette';

interface RegisteredCommandItem {
  id: string;
  value: string;
  label: string;
  keywords?: ReadonlyArray<string>;
  group?: string;
  disabled: boolean;
  onSelectRef: RefObject<(() => void) | undefined>;
}

interface CommandPaletteContextValue {
  contentId: string;
  listId: string;
  open: boolean;
  setOpen: (next: boolean) => void;
  query: string;
  setQuery: (next: string) => void;
  highlightedValue: string | undefined;
  setHighlightedValue: (val: string | undefined) => void;
  registerItem: (item: RegisteredCommandItem) => () => void;
  visibleItems: ReadonlyArray<RegisteredCommandItem>;
  isItemVisible: (value: string) => boolean;
  hasVisibleInGroup: (groupName: string) => boolean;
  selectItemByValue: (value: string) => void;
  contentRef: RefObject<HTMLDivElement | null>;
  inputRef: RefObject<HTMLInputElement | null>;
}

const [CommandPaletteProvider, useCommandPaletteContext] =
  createStrictContext<CommandPaletteContextValue>('CommandPalette.Root');

const [, , CommandGroupContext] = createStrictContext<string>('CommandPalette.Group');

function CommandPaletteRoot({
  children,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  query: queryProp,
  defaultQuery = '',
  onQueryChange,
  enableShortcut = true,
  shortcutKey = 'k',
  filter = defaultCommandFilter,
}: CommandPaletteRootProps) {
  const baseId = useId();
  const contentId = `${baseId}-content`;
  const listId = `${baseId}-list`;
  const contentRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [items, setItems] = useState<RegisteredCommandItem[]>([]);
  const [highlightedValue, setHighlightedValue] = useState<string | undefined>(undefined);

  const [open, setOpenState] = useControllableState<boolean>({
    prop: openProp,
    defaultProp: defaultOpen,
    onChange: onOpenChange,
  });

  const [query, setQuery] = useControllableState<string>({
    prop: queryProp,
    defaultProp: defaultQuery,
    onChange: onQueryChange,
  });

  const setOpen = useCallback(
    (next: boolean) => {
      if (!next) {
        setQuery('');
        setHighlightedValue(undefined);
      }
      setOpenState(next);
    },
    [setOpenState, setQuery],
  );

  useEffect(() => {
    if (!enableShortcut) return;
    const targetKey = shortcutKey.toLowerCase();
    const onGlobalKeyDown = (event: globalThis.KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === targetKey) {
        event.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => {
      window.removeEventListener('keydown', onGlobalKeyDown);
    };
  }, [enableShortcut, open, setOpen, shortcutKey]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const visibleItems = useMemo(
    () =>
      items.filter((item) =>
        filter(
          {
            value: item.value,
            label: item.label,
            keywords: item.keywords,
            group: item.group,
            disabled: item.disabled,
          },
          query,
        ),
      ),
    [filter, items, query],
  );

  const visibleSet = useMemo(
    () => new Set(visibleItems.map((item) => item.value)),
    [visibleItems],
  );

  const isItemVisible = useCallback((value: string) => visibleSet.has(value), [visibleSet]);

  const hasVisibleInGroup = useCallback(
    (groupName: string) => visibleItems.some((item) => item.group === groupName),
    [visibleItems],
  );

  useEffect(() => {
    if (!open) return;
    const enabled = visibleItems.filter((item) => !item.disabled);
    if (enabled.length === 0) {
      setHighlightedValue(undefined);
      return;
    }
    const stillVisible = enabled.some((item) => item.value === highlightedValue);
    if (!stillVisible) {
      setHighlightedValue(enabled[0]?.value);
    }
  }, [highlightedValue, open, visibleItems]);

  const registerItem = useCallback((item: RegisteredCommandItem) => {
    setItems((prev) => {
      const filtered = prev.filter((existing) => existing.value !== item.value);
      return [...filtered, item];
    });
    return () => {
      setItems((prev) => prev.filter((existing) => existing.value !== item.value));
    };
  }, []);

  const selectItemByValue = useCallback(
    (value: string) => {
      const target = items.find((item) => item.value === value);
      if (!target || target.disabled) return;
      target.onSelectRef.current?.();
      setOpen(false);
    },
    [items, setOpen],
  );

  const contextValue = useMemo<CommandPaletteContextValue>(
    () => ({
      contentId,
      listId,
      open,
      setOpen,
      query,
      setQuery,
      highlightedValue,
      setHighlightedValue,
      registerItem,
      visibleItems,
      isItemVisible,
      hasVisibleInGroup,
      selectItemByValue,
      contentRef,
      inputRef,
    }),
    [
      contentId,
      hasVisibleInGroup,
      highlightedValue,
      isItemVisible,
      listId,
      open,
      query,
      registerItem,
      selectItemByValue,
      setOpen,
      setQuery,
      visibleItems,
    ],
  );

  return <CommandPaletteProvider value={contextValue}>{children}</CommandPaletteProvider>;
}

function CommandPalettePortal({ children, container, disabled }: CommandPalettePortalProps) {
  const { open } = useCommandPaletteContext('CommandPalette.Portal');
  if (!open) return null;
  return (
    <Portal container={container} disabled={disabled}>
      {children}
    </Portal>
  );
}

function CommandPaletteOverlay({
  asChild = false,
  children,
  ...props
}: CommandPaletteOverlayProps) {
  const { open } = useCommandPaletteContext('CommandPalette.Overlay');
  if (!open) return null;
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

function CommandPaletteContent({
  asChild = false,
  children,
  ...props
}: CommandPaletteContentProps) {
  const { open, setOpen, contentRef, inputRef, contentId } =
    useCommandPaletteContext('CommandPalette.Content');

  useDismissableLayer({
    enabled: open,
    containerRef: contentRef,
    onDismiss: () => setOpen(false),
  });

  useFocusTrap({
    active: open,
    containerRef: contentRef,
    autoFocus: true,
    restoreFocus: true,
    initialFocusRef: inputRef,
  });

  if (!open) return null;

  const contentProps = {
    ...props,
    ref: composeRefs(contentRef),
    id: props.id ?? contentId,
    role: 'dialog' as const,
    'aria-modal': true as const,
    tabIndex: props.tabIndex ?? -1,
    'data-state': 'open' as const,
  };

  if (asChild) {
    return <Slot {...(contentProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }
  return <div {...contentProps}>{children}</div>;
}

function CommandPaletteInput({
  asChild = false,
  onChange,
  onKeyDown,
  children,
  ...props
}: CommandPaletteInputProps) {
  const {
    open,
    query,
    setQuery,
    listId,
    visibleItems,
    highlightedValue,
    setHighlightedValue,
    selectItemByValue,
    inputRef,
  } = useCommandPaletteContext('CommandPalette.Input');

  const enabledVisible = visibleItems.filter((item) => !item.disabled);
  const highlightedItem = enabledVisible.find((item) => item.value === highlightedValue);

  const moveHighlight = (delta: 1 | -1) => {
    if (enabledVisible.length === 0) return;
    const currentIndex = enabledVisible.findIndex((item) => item.value === highlightedValue);
    const nextIndex =
      currentIndex < 0
        ? delta === 1
          ? 0
          : enabledVisible.length - 1
        : (currentIndex + delta + enabledVisible.length) % enabledVisible.length;
    setHighlightedValue(enabledVisible[nextIndex]?.value);
  };

  const inputProps = {
    ...props,
    ref: composeRefs(inputRef),
    role: 'combobox' as const,
    'aria-autocomplete': 'list' as const,
    'aria-expanded': open,
    'aria-controls': listId,
    'aria-activedescendant': highlightedItem ? highlightedItem.id : undefined,
    value: props.value ?? query,
    onChange: composeEventHandlers(onChange, (event: ChangeEvent<HTMLInputElement>) => {
      setQuery(event.target.value);
    }),
    onKeyDown: composeEventHandlers(onKeyDown, (event: KeyboardEvent<HTMLInputElement>) => {
      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault();
          moveHighlight(1);
          break;
        case 'ArrowUp':
          event.preventDefault();
          moveHighlight(-1);
          break;
        case 'Home':
          if (enabledVisible.length > 0) {
            event.preventDefault();
            setHighlightedValue(enabledVisible[0]?.value);
          }
          break;
        case 'End':
          if (enabledVisible.length > 0) {
            event.preventDefault();
            setHighlightedValue(enabledVisible[enabledVisible.length - 1]?.value);
          }
          break;
        case 'Enter':
          if (highlightedValue !== undefined) {
            event.preventDefault();
            selectItemByValue(highlightedValue);
          }
          break;
      }
    }),
  };

  if (asChild) {
    return <Slot {...(inputProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }
  return <input {...inputProps} />;
}

function CommandPaletteList({ asChild = false, children, ...props }: CommandPaletteListProps) {
  const { listId } = useCommandPaletteContext('CommandPalette.List');

  const listProps = {
    ...props,
    id: props.id ?? listId,
    role: 'listbox' as const,
  };

  if (asChild) {
    return <Slot {...listProps}>{children}</Slot>;
  }
  return <div {...listProps}>{children}</div>;
}

function CommandPaletteGroup({
  heading,
  name,
  children,
  ...props
}: CommandPaletteGroupProps) {
  const { hasVisibleInGroup } = useCommandPaletteContext('CommandPalette.Group');
  const groupId = useId();
  const groupKey = name ?? (typeof heading === 'string' ? heading : groupId);
  const visible = hasVisibleInGroup(groupKey);

  return (
    <CommandGroupContext.Provider value={groupKey}>
      <div
        role="group"
        aria-labelledby={heading ? `${groupId}-heading` : undefined}
        hidden={!visible}
        {...props}
      >
        {heading ? (
          <div id={`${groupId}-heading`} data-command-group-heading="">
            {heading}
          </div>
        ) : null}
        {children}
      </div>
    </CommandGroupContext.Provider>
  );
}

function CommandPaletteItem({
  value,
  label,
  keywords,
  group,
  disabled = false,
  onSelect,
  asChild = false,
  onClick,
  onMouseEnter,
  children,
  ...props
}: CommandPaletteItemProps) {
  const {
    registerItem,
    isItemVisible,
    highlightedValue,
    setHighlightedValue,
    selectItemByValue,
  } = useCommandPaletteContext('CommandPalette.Item');
  const parentGroup = useContext(CommandGroupContext);
  const itemId = useId();
  const resolvedGroup = group ?? parentGroup ?? undefined;
  const resolvedLabel = label ?? (typeof children === 'string' ? children : value);

  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    return registerItem({
      id: itemId,
      value,
      label: resolvedLabel,
      keywords,
      group: resolvedGroup,
      disabled,
      onSelectRef,
    });
  }, [disabled, itemId, keywords, registerItem, resolvedGroup, resolvedLabel, value]);

  if (!isItemVisible(value)) {
    return null;
  }

  const highlighted = highlightedValue === value;

  const itemProps = {
    ...props,
    id: props.id ?? itemId,
    role: 'option' as const,
    'aria-selected': highlighted,
    'aria-disabled': disabled || undefined,
    'data-highlighted': highlighted ? ('' as const) : undefined,
    'data-disabled': disabled ? ('' as const) : undefined,
    onMouseEnter: composeEventHandlers(onMouseEnter, () => {
      if (!disabled) setHighlightedValue(value);
    }),
    onClick: composeEventHandlers(onClick, () => {
      if (!disabled) selectItemByValue(value);
    }),
  };

  if (asChild) {
    return <Slot {...(itemProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }
  return <div {...itemProps}>{children}</div>;
}

function CommandPaletteEmpty({ children, ...props }: CommandPaletteEmptyProps) {
  const { visibleItems } = useCommandPaletteContext('CommandPalette.Empty');
  if (visibleItems.length > 0) {
    return null;
  }
  return (
    <div role="status" {...props}>
      {children}
    </div>
  );
}

/**
 * Unstyled Compound CommandPalette primitives with global Cmd/Ctrl+K shortcut,
 * FocusTrap, DismissableLayer, grouped filtering, and keyboard navigation.
 */
export const CommandPalette = {
  Root: CommandPaletteRoot,
  Portal: CommandPalettePortal,
  Overlay: CommandPaletteOverlay,
  Content: CommandPaletteContent,
  Input: CommandPaletteInput,
  List: CommandPaletteList,
  Group: CommandPaletteGroup,
  Item: CommandPaletteItem,
  Empty: CommandPaletteEmpty,
};
