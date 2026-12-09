'use client';

import { useCallback, useId, useMemo, useRef, useState } from 'react';
import type { ButtonHTMLAttributes, HTMLAttributes, KeyboardEvent } from 'react';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { useControllableState } from '@headless/ui/shared/useControllableState';
import { useDismissableLayer } from '@headless/ui/shared/useDismissableLayer';
import type {
  HeadlessSelectOption,
  UseSelectOptions,
  UseSelectReturn,
} from './select.types';

function findNextEnabledIndex<T extends string>(
  options: ReadonlyArray<HeadlessSelectOption<T>>,
  startIndex: number,
  step: 1 | -1,
): number {
  const count = options.length;
  if (count === 0) return -1;

  for (let offset = 0; offset < count; offset++) {
    const idx = (startIndex + offset * step + count) % count;
    if (!options[idx]?.disabled) {
      return idx;
    }
  }
  return -1;
}

/** Headless Select hook providing controllable state, keyboard navigation, and ARIA prop getters. */
export function useSelect<T extends string = string>({
  options,
  value: valueProp,
  defaultValue,
  onValueChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  ignoreRefs,
}: UseSelectOptions<T>): UseSelectReturn<T> {
  const baseId = useId();
  const listboxId = `${baseId}-listbox`;
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [value, setValue] = useControllableState<T | undefined>({
    prop: valueProp,
    defaultProp: defaultValue,
    onChange: (next) => {
      if (next !== undefined) {
        onValueChange?.(next);
      }
    },
  });

  const [open, setOpenState] = useControllableState<boolean>({
    prop: openProp,
    defaultProp: defaultOpen,
    onChange: onOpenChange,
  });

  const selectedIndex = useMemo(
    () => options.findIndex((option) => option.value === value),
    [options, value],
  );

  const [highlightedIndex, setHighlightedIndex] = useState<number>(() =>
    selectedIndex >= 0 ? selectedIndex : findNextEnabledIndex(options, 0, 1),
  );

  const selectedOption = useMemo(
    () => (selectedIndex >= 0 ? options[selectedIndex] : undefined),
    [options, selectedIndex],
  );

  const setOpen = useCallback(
    (next: boolean) => {
      if (disabled && next) return;
      if (next) {
        const initialIdx =
          selectedIndex >= 0 && !options[selectedIndex]?.disabled
            ? selectedIndex
            : findNextEnabledIndex(options, 0, 1);
        setHighlightedIndex(initialIdx);
      }
      setOpenState(next);
    },
    [disabled, options, selectedIndex, setOpenState],
  );

  const selectValue = useCallback(
    (nextValue: T) => {
      const target = options.find((opt) => opt.value === nextValue);
      if (!target || target.disabled) return;
      setValue(nextValue);
      setOpenState(false);
    },
    [options, setOpenState, setValue],
  );

  useDismissableLayer({
    enabled: open,
    containerRef,
    ignoreRefs,
    onDismiss: () => setOpenState(false),
  });

  const getOptionId = useCallback(
    (index: number) => `${baseId}-option-${index}`,
    [baseId],
  );

  const getTriggerProps = useCallback(
    (userProps: ButtonHTMLAttributes<HTMLButtonElement> = {}) => ({
      ...userProps,
      type: 'button' as const,
      role: 'combobox' as const,
      'aria-haspopup': 'listbox' as const,
      'aria-expanded': open,
      'aria-controls': listboxId,
      'aria-activedescendant':
        open && highlightedIndex >= 0 ? getOptionId(highlightedIndex) : undefined,
      disabled,
      'data-state': (open ? 'open' : 'closed') as 'open' | 'closed',
      'data-disabled': disabled ? ('' as const) : undefined,
      onClick: composeEventHandlers(userProps.onClick, () => {
        setOpen(!open);
      }),
      onKeyDown: composeEventHandlers(
        userProps.onKeyDown,
        (event: KeyboardEvent<HTMLButtonElement>) => {
          if (disabled) return;

          switch (event.key) {
            case 'ArrowDown': {
              event.preventDefault();
              if (!open) {
                setOpen(true);
              } else {
                setHighlightedIndex((prev) => findNextEnabledIndex(options, prev + 1, 1));
              }
              break;
            }
            case 'ArrowUp': {
              event.preventDefault();
              if (!open) {
                setOpen(true);
              } else {
                setHighlightedIndex((prev) => findNextEnabledIndex(options, prev - 1, -1));
              }
              break;
            }
            case 'Home': {
              if (open) {
                event.preventDefault();
                setHighlightedIndex(findNextEnabledIndex(options, 0, 1));
              }
              break;
            }
            case 'End': {
              if (open) {
                event.preventDefault();
                setHighlightedIndex(findNextEnabledIndex(options, options.length - 1, -1));
              }
              break;
            }
            case 'Enter':
            case ' ': {
              event.preventDefault();
              if (!open) {
                setOpen(true);
              } else if (highlightedIndex >= 0) {
                const target = options[highlightedIndex];
                if (target && !target.disabled) {
                  selectValue(target.value);
                }
              }
              break;
            }
            case 'Escape': {
              if (open) {
                event.preventDefault();
                setOpen(false);
              }
              break;
            }
          }
        },
      ),
    }),
    [disabled, getOptionId, highlightedIndex, listboxId, open, options, selectValue, setOpen],
  );

  const getListboxProps = useCallback(
    (userProps: HTMLAttributes<HTMLUListElement> = {}) => ({
      ...userProps,
      id: listboxId,
      role: 'listbox' as const,
      tabIndex: -1,
      'data-state': (open ? 'open' : 'closed') as 'open' | 'closed',
    }),
    [listboxId, open],
  );

  const getOptionProps = useCallback(
    (
      option: HeadlessSelectOption<T>,
      index: number,
      userProps: HTMLAttributes<HTMLLIElement> = {},
    ) => {
      const isSelected = option.value === value;
      const isHighlighted = index === highlightedIndex;
      const isDisabled = Boolean(option.disabled);

      return {
        ...userProps,
        id: getOptionId(index),
        role: 'option' as const,
        'aria-selected': isSelected,
        'aria-disabled': isDisabled || undefined,
        'data-selected': isSelected ? ('' as const) : undefined,
        'data-highlighted': isHighlighted ? ('' as const) : undefined,
        'data-disabled': isDisabled ? ('' as const) : undefined,
        onMouseEnter: composeEventHandlers(userProps.onMouseEnter, () => {
          if (!isDisabled) {
            setHighlightedIndex(index);
          }
        }),
        onClick: composeEventHandlers(userProps.onClick, () => {
          if (!isDisabled) {
            selectValue(option.value);
          }
        }),
      };
    },
    [getOptionId, highlightedIndex, selectValue, value],
  );

  return {
    open,
    setOpen,
    value,
    selectedOption,
    highlightedIndex,
    setHighlightedIndex,
    containerRef,
    selectValue,
    getTriggerProps,
    getListboxProps,
    getOptionProps,
  };
}
