'use client';

import { useCallback, useId, useMemo, useRef, useState } from 'react';
import type {
  ButtonHTMLAttributes,
  ChangeEvent,
  HTMLAttributes,
  InputHTMLAttributes,
  KeyboardEvent,
} from 'react';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { useControllableState } from '@headless/ui/shared/useControllableState';
import { useDismissableLayer } from '@headless/ui/shared/useDismissableLayer';
import type {
  ComboboxFilterFn,
  HeadlessComboboxOption,
  UseComboboxOptions,
  UseComboboxReturn,
} from './combobox.types';

const defaultComboboxFilter: ComboboxFilterFn = (label, query, value) => {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;
  return label.toLowerCase().includes(normalized) || value.toLowerCase().includes(normalized);
};

function normalizeSelected<T extends string>(
  raw: T | ReadonlyArray<T> | undefined,
  multiple: boolean,
): T[] {
  if (raw === undefined) return [];
  if (Array.isArray(raw)) {
    return multiple ? [...raw] : raw[0] !== undefined ? [raw[0]] : [];
  }
  return typeof raw === 'string' && raw !== '' ? [raw] : [];
}

/** Headless Combobox hook supporting search filtering, single/multi-select, and keyboard navigation. */
export function useCombobox<T extends string = string>({
  options,
  multiple = false,
  value: valueProp,
  defaultValue,
  onValueChange,
  inputValue: inputValueProp,
  defaultInputValue = '',
  onInputValueChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  closeOnSelect,
  filter = defaultComboboxFilter,
  ignoreRefs,
}: UseComboboxOptions<T>): UseComboboxReturn<T> {
  const baseId = useId();
  const listboxId = `${baseId}-listbox`;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [rawValue, setRawValue] = useControllableState<T | ReadonlyArray<T> | undefined>({
    prop: valueProp,
    defaultProp: defaultValue,
    onChange: (next) => {
      if (next !== undefined) {
        onValueChange?.(next as T | T[]);
      }
    },
  });

  const selectedValues = useMemo(
    () => normalizeSelected<T>(rawValue, multiple),
    [multiple, rawValue],
  );

  const [inputValue, setInputValueState] = useControllableState<string>({
    prop: inputValueProp,
    defaultProp: defaultInputValue,
    onChange: onInputValueChange,
  });

  const [isFiltering, setIsFiltering] = useState(false);

  const [open, setOpenState] = useControllableState<boolean>({
    prop: openProp,
    defaultProp: defaultOpen,
    onChange: onOpenChange,
  });

  const filteredOptions = useMemo(
    () =>
      isFiltering
        ? options.filter((opt) => filter(opt.label, inputValue, opt.value))
        : options,
    [filter, inputValue, isFiltering, options],
  );

  const [highlightedIndex, setHighlightedIndex] = useState<number>(() =>
    filteredOptions.findIndex((opt) => !opt.disabled),
  );

  const setOpen = useCallback(
    (next: boolean) => {
      if (disabled && next) return;
      if (!next) {
        setIsFiltering(false);
      } else {
        setHighlightedIndex(filteredOptions.findIndex((opt) => !opt.disabled));
      }
      setOpenState(next);
    },
    [disabled, filteredOptions, setOpenState],
  );

  const setInputValue = useCallback(
    (next: string) => {
      setIsFiltering(next.length > 0);
      setInputValueState(next);
    },
    [setInputValueState],
  );

  const shouldCloseOnSelect = closeOnSelect ?? !multiple;

  const selectValue = useCallback(
    (nextValue: T) => {
      const target = options.find((opt) => opt.value === nextValue);
      if (target?.disabled) return;

      if (multiple) {
        const exists = selectedValues.includes(nextValue);
        const nextList = exists
          ? selectedValues.filter((item) => item !== nextValue)
          : [...selectedValues, nextValue];
        setRawValue(nextList);
        setInputValue('');
      } else {
        setRawValue(nextValue);
        if (target) {
          setInputValueState(target.label);
        }
        setIsFiltering(false);
      }

      if (shouldCloseOnSelect) {
        setOpen(false);
      }
    },
    [
      multiple,
      options,
      selectedValues,
      setInputValue,
      setInputValueState,
      setOpen,
      setRawValue,
      shouldCloseOnSelect,
    ],
  );

  useDismissableLayer({
    enabled: open,
    containerRef,
    ignoreRefs,
    onDismiss: () => setOpen(false),
  });

  const findEnabledIndex = useCallback(
    (startIndex: number, direction: 1 | -1) => {
      if (filteredOptions.length === 0) return -1;
      for (let step = 0; step < filteredOptions.length; step++) {
        const idx =
          (startIndex + direction * step + filteredOptions.length) % filteredOptions.length;
        const opt = filteredOptions[idx];
        if (opt && !opt.disabled) return idx;
      }
      return -1;
    },
    [filteredOptions],
  );

  const getInputProps = useCallback(
    (userProps: InputHTMLAttributes<HTMLInputElement> = {}) => {
      const activeOpt = filteredOptions[highlightedIndex];
      const activeDescendantId =
        open && activeOpt ? `${baseId}-option-${highlightedIndex}` : undefined;

      return {
        ...userProps,
        role: 'combobox' as const,
        'aria-expanded': open,
        'aria-autocomplete': 'list' as const,
        'aria-controls': open ? listboxId : undefined,
        'aria-activedescendant': activeDescendantId,
        disabled: disabled || userProps.disabled,
        value: userProps.value ?? inputValue,
        'data-state': (open ? 'open' : 'closed') as 'open' | 'closed',
        onChange: composeEventHandlers(
          userProps.onChange,
          (event: ChangeEvent<HTMLInputElement>) => {
            setInputValue(event.target.value);
            if (!open) {
              setOpenState(true);
            }
            const nextList = options.filter((opt) =>
              filter(opt.label, event.target.value, opt.value),
            );
            setHighlightedIndex(nextList.findIndex((opt) => !opt.disabled));
          },
        ),
        onKeyDown: composeEventHandlers(
          userProps.onKeyDown,
          (event: KeyboardEvent<HTMLInputElement>) => {
            if (disabled) return;
            switch (event.key) {
              case 'ArrowDown':
                event.preventDefault();
                if (!open) {
                  setOpen(true);
                } else {
                  setHighlightedIndex(findEnabledIndex(highlightedIndex + 1, 1));
                }
                break;
              case 'ArrowUp':
                event.preventDefault();
                if (!open) {
                  setOpen(true);
                } else {
                  setHighlightedIndex(findEnabledIndex(highlightedIndex - 1, -1));
                }
                break;
              case 'Home':
                if (open && filteredOptions.length > 0) {
                  event.preventDefault();
                  setHighlightedIndex(filteredOptions.findIndex((opt) => !opt.disabled));
                }
                break;
              case 'End':
                if (open && filteredOptions.length > 0) {
                  event.preventDefault();
                  setHighlightedIndex(findEnabledIndex(filteredOptions.length - 1, -1));
                }
                break;
              case 'Enter':
                if (open) {
                  const opt = filteredOptions[highlightedIndex];
                  if (opt && !opt.disabled) {
                    event.preventDefault();
                    selectValue(opt.value);
                  }
                } else {
                  event.preventDefault();
                  setOpen(true);
                }
                break;
              case 'Escape':
                if (open) {
                  event.preventDefault();
                  setOpen(false);
                }
                break;
            }
          },
        ),
      };
    },
    [
      baseId,
      disabled,
      filter,
      filteredOptions,
      findEnabledIndex,
      highlightedIndex,
      inputValue,
      listboxId,
      open,
      options,
      selectValue,
      setInputValue,
      setOpen,
      setOpenState,
    ],
  );

  const getTriggerProps = useCallback(
    (userProps: ButtonHTMLAttributes<HTMLButtonElement> = {}) => ({
      ...userProps,
      type: 'button' as const,
      disabled: disabled || Boolean(userProps.disabled),
      tabIndex: userProps.tabIndex ?? -1,
      'aria-expanded': open,
      'aria-controls': open ? listboxId : undefined,
      'data-state': (open ? 'open' : 'closed') as 'open' | 'closed',
      onClick: composeEventHandlers(userProps.onClick, () => {
        if (!disabled) {
          setOpen(!open);
          inputRef.current?.focus();
        }
      }),
    }),
    [disabled, listboxId, open, setOpen],
  );

  const getListboxProps = useCallback(
    (userProps: HTMLAttributes<HTMLDivElement> = {}) => ({
      ...userProps,
      id: userProps.id ?? listboxId,
      role: 'listbox' as const,
      'aria-multiselectable': multiple || undefined,
      'data-state': (open ? 'open' : 'closed') as 'open' | 'closed',
    }),
    [listboxId, multiple, open],
  );

  const getOptionProps = useCallback(
    (
      option: HeadlessComboboxOption<T>,
      index: number,
      userProps: HTMLAttributes<HTMLDivElement> = {},
    ) => {
      const selected = selectedValues.includes(option.value);
      const highlighted = index === highlightedIndex;
      return {
        ...userProps,
        id: userProps.id ?? `${baseId}-option-${index}`,
        role: 'option' as const,
        'aria-selected': selected,
        'aria-disabled': option.disabled || undefined,
        'data-selected': selected ? ('' as const) : undefined,
        'data-highlighted': highlighted ? ('' as const) : undefined,
        'data-disabled': option.disabled ? ('' as const) : undefined,
        onMouseDown: composeEventHandlers(userProps.onMouseDown, (event) => {
          event.preventDefault();
        }),
        onMouseEnter: composeEventHandlers(userProps.onMouseEnter, () => {
          if (!option.disabled) setHighlightedIndex(index);
        }),
        onClick: composeEventHandlers(userProps.onClick, () => {
          if (!option.disabled) {
            selectValue(option.value);
          }
        }),
      };
    },
    [baseId, highlightedIndex, selectValue, selectedValues],
  );

  return {
    open,
    setOpen,
    inputValue,
    setInputValue,
    selectedValues,
    filteredOptions,
    highlightedIndex,
    setHighlightedIndex,
    containerRef,
    inputRef,
    selectValue,
    getInputProps,
    getTriggerProps,
    getListboxProps,
    getOptionProps,
  };
}
