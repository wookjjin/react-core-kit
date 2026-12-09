'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, HTMLAttributes, InputHTMLAttributes, KeyboardEvent } from 'react';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { useControllableState } from '@headless/ui/shared/useControllableState';
import { useDismissableLayer } from '@headless/ui/shared/useDismissableLayer';
import { useFocusTrap } from '@headless/ui/shared/useFocusTrap';
import type {
  CommandFilterFn,
  HeadlessCommandItem,
  UseCommandPaletteOptions,
  UseCommandPaletteReturn,
} from './commandPalette.types';

export const defaultCommandFilter: CommandFilterFn = (item, query) => {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;
  if (item.label.toLowerCase().includes(normalized)) return true;
  if (item.value.toLowerCase().includes(normalized)) return true;
  return Boolean(item.keywords?.some((kw) => kw.toLowerCase().includes(normalized)));
};

/**
 * Headless CommandPalette hook providing global Cmd/Ctrl+K shortcut, focus trap,
 * search filtering, and Up/Down/Home/End/Enter/Escape keyboard navigation.
 */
export function useCommandPalette({
  items,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  query: queryProp,
  defaultQuery = '',
  onQueryChange,
  enableShortcut = true,
  shortcutKey = 'k',
  filter = defaultCommandFilter,
}: UseCommandPaletteOptions): UseCommandPaletteReturn {
  const baseId = useId();
  const listId = `${baseId}-list`;
  const contentRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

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

  const filteredItems = useMemo(
    () => items.filter((item) => filter(item, query)),
    [filter, items, query],
  );

  const [highlightedIndex, setHighlightedIndex] = useState<number>(() =>
    filteredItems.findIndex((item) => !item.disabled),
  );

  const setOpen = useCallback(
    (next: boolean) => {
      if (!next) {
        setQuery('');
      } else {
        setHighlightedIndex(filteredItems.findIndex((item) => !item.disabled));
      }
      setOpenState(next);
    },
    [filteredItems, setOpenState, setQuery],
  );

  useEffect(() => {
    if (!enableShortcut) return;
    const targetKey = shortcutKey.toLowerCase();
    const handleGlobalKeyDown = (event: globalThis.KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === targetKey) {
        event.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown);
    };
  }, [enableShortcut, open, setOpen, shortcutKey]);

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

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const selectItem = useCallback(
    (item: HeadlessCommandItem) => {
      if (item.disabled) return;
      item.onSelect?.();
      setOpen(false);
    },
    [setOpen],
  );

  const findEnabledIndex = useCallback(
    (startIndex: number, direction: 1 | -1) => {
      if (filteredItems.length === 0) return -1;
      for (let step = 0; step < filteredItems.length; step++) {
        const idx =
          (startIndex + direction * step + filteredItems.length) % filteredItems.length;
        const item = filteredItems[idx];
        if (item && !item.disabled) return idx;
      }
      return -1;
    },
    [filteredItems],
  );

  const getInputProps = useCallback(
    (userProps: InputHTMLAttributes<HTMLInputElement> = {}) => {
      const activeItem = filteredItems[highlightedIndex];
      return {
        ...userProps,
        role: 'combobox' as const,
        'aria-expanded': open,
        'aria-autocomplete': 'list' as const,
        'aria-controls': open ? listId : undefined,
        'aria-activedescendant':
          open && activeItem ? `${baseId}-item-${highlightedIndex}` : undefined,
        value: userProps.value ?? query,
        onChange: composeEventHandlers(
          userProps.onChange,
          (event: ChangeEvent<HTMLInputElement>) => {
            const nextQuery = event.target.value;
            setQuery(nextQuery);
            const nextFiltered = items.filter((item) => filter(item, nextQuery));
            setHighlightedIndex(nextFiltered.findIndex((item) => !item.disabled));
          },
        ),
        onKeyDown: composeEventHandlers(
          userProps.onKeyDown,
          (event: KeyboardEvent<HTMLInputElement>) => {
            switch (event.key) {
              case 'ArrowDown':
                event.preventDefault();
                setHighlightedIndex(findEnabledIndex(highlightedIndex + 1, 1));
                break;
              case 'ArrowUp':
                event.preventDefault();
                setHighlightedIndex(findEnabledIndex(highlightedIndex - 1, -1));
                break;
              case 'Home':
                if (filteredItems.length > 0) {
                  event.preventDefault();
                  setHighlightedIndex(filteredItems.findIndex((item) => !item.disabled));
                }
                break;
              case 'End':
                if (filteredItems.length > 0) {
                  event.preventDefault();
                  setHighlightedIndex(findEnabledIndex(filteredItems.length - 1, -1));
                }
                break;
              case 'Enter': {
                const target = filteredItems[highlightedIndex];
                if (target && !target.disabled) {
                  event.preventDefault();
                  selectItem(target);
                }
                break;
              }
            }
          },
        ),
      };
    },
    [
      baseId,
      filter,
      filteredItems,
      findEnabledIndex,
      highlightedIndex,
      items,
      listId,
      open,
      query,
      selectItem,
      setQuery,
    ],
  );

  const getListProps = useCallback(
    (userProps: HTMLAttributes<HTMLDivElement> = {}) => ({
      ...userProps,
      id: userProps.id ?? listId,
      role: 'listbox' as const,
    }),
    [listId],
  );

  const getItemProps = useCallback(
    (
      item: HeadlessCommandItem,
      index: number,
      userProps: HTMLAttributes<HTMLDivElement> = {},
    ) => {
      const highlighted = index === highlightedIndex;
      return {
        ...userProps,
        id: userProps.id ?? `${baseId}-item-${index}`,
        role: 'option' as const,
        'aria-selected': highlighted,
        'aria-disabled': item.disabled || undefined,
        'data-highlighted': highlighted ? ('' as const) : undefined,
        'data-disabled': item.disabled ? ('' as const) : undefined,
        onMouseEnter: composeEventHandlers(userProps.onMouseEnter, () => {
          if (!item.disabled) setHighlightedIndex(index);
        }),
        onClick: composeEventHandlers(userProps.onClick, () => {
          selectItem(item);
        }),
      };
    },
    [baseId, highlightedIndex, selectItem],
  );

  return {
    open,
    setOpen,
    query,
    setQuery,
    filteredItems,
    highlightedIndex,
    setHighlightedIndex,
    contentRef,
    inputRef,
    selectItem,
    getInputProps,
    getListProps,
    getItemProps,
  };
}
