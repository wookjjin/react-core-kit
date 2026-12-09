'use client';

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  ChangeEvent,
  CSSProperties,
  HTMLAttributes,
  KeyboardEvent,
  RefObject,
} from 'react';
import { Portal } from '@headless/ui/shared/Portal';
import { Slot } from '@headless/ui/shared/Slot';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { composeRefs } from '@headless/ui/shared/composeRefs';
import { createStrictContext } from '@headless/ui/shared/createStrictContext';
import { useControllableState } from '@headless/ui/shared/useControllableState';
import { useDismissableLayer } from '@headless/ui/shared/useDismissableLayer';
import { useOptionalFieldContext } from '@headless/ui/components/field/Field';
import { computePopoverCoords } from '@headless/ui/components/popover/usePopover';
import type {
  ComboboxContentProps,
  ComboboxEmptyProps,
  ComboboxFilterFn,
  ComboboxInputProps,
  ComboboxItemProps,
  ComboboxPortalProps,
  ComboboxRootProps,
  ComboboxTriggerProps,
} from './combobox.types';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const defaultComboboxFilter: ComboboxFilterFn = (label, query, value) => {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;
  return label.toLowerCase().includes(normalized) || value.toLowerCase().includes(normalized);
};

function normalizeSelected(
  raw: string | ReadonlyArray<string> | undefined,
  multiple: boolean,
): string[] {
  if (raw === undefined) return [];
  if (Array.isArray(raw)) {
    return multiple ? [...raw] : raw[0] !== undefined ? [raw[0]] : [];
  }
  return typeof raw === 'string' && raw !== '' ? [raw] : [];
}

interface RegisteredComboboxItem {
  id: string;
  value: string;
  label: string;
  disabled: boolean;
}

interface ComboboxContextValue {
  baseId: string;
  listboxId: string;
  open: boolean;
  setOpen: (next: boolean) => void;
  multiple: boolean;
  selectedValues: string[];
  selectValue: (value: string) => void;
  inputValue: string;
  setInputValue: (next: string, filtering?: boolean) => void;
  disabled: boolean;
  highlightedValue: string | undefined;
  setHighlightedValue: (value: string | undefined) => void;
  registerItem: (item: RegisteredComboboxItem) => () => void;
  items: ReadonlyArray<RegisteredComboboxItem>;
  visibleItems: ReadonlyArray<RegisteredComboboxItem>;
  isItemVisible: (value: string) => boolean;
  containerRef: RefObject<HTMLDivElement | null>;
  inputRef: RefObject<HTMLInputElement | null>;
  contentRef: RefObject<HTMLDivElement | null>;
}

const [ComboboxProvider, useComboboxContext] =
  createStrictContext<ComboboxContextValue>('Combobox.Root');

function ComboboxRoot({
  children,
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
  className,
}: ComboboxRootProps) {
  const baseId = useId();
  const listboxId = `${baseId}-listbox`;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const ignoreRefs = useMemo(() => [contentRef], []);

  const [items, setItems] = useState<RegisteredComboboxItem[]>([]);
  const [isFiltering, setIsFiltering] = useState(false);
  const [highlightedValue, setHighlightedValue] = useState<string | undefined>(undefined);

  const [rawValue, setRawValue] = useControllableState<string | ReadonlyArray<string> | undefined>({
    prop: valueProp,
    defaultProp: defaultValue,
    onChange: (next) => {
      if (next !== undefined) {
        onValueChange?.(next as string | string[]);
      }
    },
  });

  const selectedValues = useMemo(
    () => normalizeSelected(rawValue, multiple),
    [multiple, rawValue],
  );

  const [inputValue, setInputValueRaw] = useControllableState<string>({
    prop: inputValueProp,
    defaultProp: defaultInputValue,
    onChange: onInputValueChange,
  });

  const [open, setOpenState] = useControllableState<boolean>({
    prop: openProp,
    defaultProp: defaultOpen,
    onChange: onOpenChange,
  });

  const visibleItems = useMemo(
    () =>
      isFiltering
        ? items.filter((item) => filter(item.label, inputValue, item.value))
        : items,
    [filter, inputValue, isFiltering, items],
  );

  const visibleValueSet = useMemo(
    () => new Set(visibleItems.map((item) => item.value)),
    [visibleItems],
  );

  const isItemVisible = useCallback(
    (val: string) => visibleValueSet.has(val),
    [visibleValueSet],
  );

  const setOpen = useCallback(
    (next: boolean) => {
      if (disabled && next) return;
      if (!next) {
        setIsFiltering(false);
        setHighlightedValue(undefined);
      }
      setOpenState(next);
    },
    [disabled, setOpenState],
  );

  const setInputValue = useCallback(
    (next: string, filtering = next.length > 0) => {
      setIsFiltering(filtering);
      setInputValueRaw(next);
    },
    [setInputValueRaw],
  );

  useEffect(() => {
    if (!open) return;
    const enabled = visibleItems.filter((item) => !item.disabled);
    if (enabled.length === 0) {
      setHighlightedValue(undefined);
      return;
    }
    const stillValid = enabled.some((item) => item.value === highlightedValue);
    if (!stillValid) {
      const selectedMatch = enabled.find((item) => selectedValues.includes(item.value));
      setHighlightedValue(selectedMatch?.value ?? enabled[0]?.value);
    }
  }, [highlightedValue, open, selectedValues, visibleItems]);

  const registerItem = useCallback((item: RegisteredComboboxItem) => {
    setItems((prev) => {
      const filtered = prev.filter((existing) => existing.value !== item.value);
      return [...filtered, item];
    });
    return () => {
      setItems((prev) => prev.filter((existing) => existing.value !== item.value));
    };
  }, []);

  const shouldCloseOnSelect = closeOnSelect ?? !multiple;

  const selectValue = useCallback(
    (nextValue: string) => {
      const item = items.find((entry) => entry.value === nextValue);
      if (item?.disabled) return;

      if (multiple) {
        const exists = selectedValues.includes(nextValue);
        const nextList = exists
          ? selectedValues.filter((val) => val !== nextValue)
          : [...selectedValues, nextValue];
        setRawValue(nextList);
        setInputValue('', false);
      } else {
        setRawValue(nextValue);
        if (item) {
          setInputValue(item.label, false);
        }
      }

      if (shouldCloseOnSelect) {
        setOpen(false);
      }
    },
    [items, multiple, selectedValues, setInputValue, setOpen, setRawValue, shouldCloseOnSelect],
  );

  useDismissableLayer({
    enabled: open,
    containerRef,
    ignoreRefs,
    onDismiss: () => setOpen(false),
  });

  const contextValue = useMemo<ComboboxContextValue>(
    () => ({
      baseId,
      listboxId,
      open,
      setOpen,
      multiple,
      selectedValues,
      selectValue,
      inputValue,
      setInputValue,
      disabled,
      highlightedValue,
      setHighlightedValue,
      registerItem,
      items,
      visibleItems,
      isItemVisible,
      containerRef,
      inputRef,
      contentRef,
    }),
    [
      baseId,
      disabled,
      highlightedValue,
      inputValue,
      isItemVisible,
      items,
      listboxId,
      multiple,
      open,
      registerItem,
      selectValue,
      selectedValues,
      setInputValue,
      setOpen,
      visibleItems,
    ],
  );

  return (
    <ComboboxProvider value={contextValue}>
      <div ref={containerRef} className={className} style={{ position: 'relative' }}>
        {children}
      </div>
    </ComboboxProvider>
  );
}

function ComboboxInput({
  asChild = false,
  onChange,
  onKeyDown,
  disabled: disabledProp,
  children,
  ...props
}: ComboboxInputProps) {
  const ctx = useComboboxContext('Combobox.Input');
  const field = useOptionalFieldContext();
  const isDisabled = Boolean(ctx.disabled || field?.disabled || disabledProp);

  const enabledVisible = ctx.visibleItems.filter((item) => !item.disabled);
  const highlightedItem = enabledVisible.find((item) => item.value === ctx.highlightedValue);

  const moveHighlight = (delta: 1 | -1) => {
    if (enabledVisible.length === 0) return;
    const currentIndex = enabledVisible.findIndex((item) => item.value === ctx.highlightedValue);
    const nextIndex =
      currentIndex < 0
        ? delta === 1
          ? 0
          : enabledVisible.length - 1
        : (currentIndex + delta + enabledVisible.length) % enabledVisible.length;
    ctx.setHighlightedValue(enabledVisible[nextIndex]?.value);
  };

  const sharedProps = {
    ...props,
    ref: composeRefs(ctx.inputRef),
    id: props.id ?? field?.controlId,
    role: 'combobox' as const,
    'aria-autocomplete': 'list' as const,
    'aria-expanded': ctx.open,
    'aria-controls': ctx.open ? ctx.listboxId : undefined,
    'aria-activedescendant': ctx.open && highlightedItem ? highlightedItem.id : undefined,
    'aria-describedby': props['aria-describedby'] ?? field?.describedBy,
    'aria-invalid': props['aria-invalid'] ?? (field?.invalid ? true : undefined),
    'aria-required': props['aria-required'] ?? (field?.required ? true : undefined),
    'data-state': (ctx.open ? 'open' : 'closed') as 'open' | 'closed',
    'data-disabled': isDisabled ? ('' as const) : undefined,
    'data-invalid': field?.invalid ? ('' as const) : undefined,
    disabled: isDisabled,
    value: props.value ?? ctx.inputValue,
    onChange: composeEventHandlers(onChange, (event: ChangeEvent<HTMLInputElement>) => {
      if (isDisabled) return;
      ctx.setInputValue(event.target.value, event.target.value.length > 0);
      if (!ctx.open) {
        ctx.setOpen(true);
      }
    }),
    onKeyDown: composeEventHandlers(onKeyDown, (event: KeyboardEvent<HTMLInputElement>) => {
      if (isDisabled) return;
      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault();
          if (!ctx.open) ctx.setOpen(true);
          else moveHighlight(1);
          break;
        case 'ArrowUp':
          event.preventDefault();
          if (!ctx.open) ctx.setOpen(true);
          else moveHighlight(-1);
          break;
        case 'Home':
          if (ctx.open && enabledVisible.length > 0) {
            event.preventDefault();
            ctx.setHighlightedValue(enabledVisible[0]?.value);
          }
          break;
        case 'End':
          if (ctx.open && enabledVisible.length > 0) {
            event.preventDefault();
            ctx.setHighlightedValue(enabledVisible[enabledVisible.length - 1]?.value);
          }
          break;
        case 'Enter':
          if (ctx.open) {
            if (ctx.highlightedValue !== undefined) {
              event.preventDefault();
              ctx.selectValue(ctx.highlightedValue);
            }
          } else {
            event.preventDefault();
            ctx.setOpen(true);
          }
          break;
        case 'Escape':
          if (ctx.open) {
            event.preventDefault();
            ctx.setOpen(false);
          }
          break;
      }
    }),
  };

  if (asChild) {
    return <Slot {...(sharedProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }

  return <input {...sharedProps} />;
}

function ComboboxTrigger({
  asChild = false,
  onClick,
  disabled: disabledProp,
  children,
  ...props
}: ComboboxTriggerProps) {
  const ctx = useComboboxContext('Combobox.Trigger');
  const field = useOptionalFieldContext();
  const isDisabled = Boolean(ctx.disabled || field?.disabled || disabledProp);

  const sharedProps = {
    ...props,
    type: 'button' as const,
    tabIndex: props.tabIndex ?? -1,
    disabled: isDisabled,
    'aria-expanded': ctx.open,
    'aria-controls': ctx.open ? ctx.listboxId : undefined,
    'data-state': (ctx.open ? 'open' : 'closed') as 'open' | 'closed',
    'data-disabled': isDisabled ? ('' as const) : undefined,
    onMouseDown: composeEventHandlers(props.onMouseDown, (event) => {
      event.preventDefault();
    }),
    onClick: composeEventHandlers(onClick, () => {
      if (!isDisabled) {
        ctx.setOpen(!ctx.open);
        ctx.inputRef.current?.focus();
      }
    }),
  };

  if (asChild) {
    return <Slot {...(sharedProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }

  return <button {...sharedProps}>{children}</button>;
}

function ComboboxPortal({ children, container, disabled }: ComboboxPortalProps) {
  const ctx = useComboboxContext('Combobox.Portal');
  if (!ctx.open) {
    return null;
  }
  return (
    <Portal container={container} disabled={disabled}>
      {children}
    </Portal>
  );
}

interface PopperCoords {
  top: number;
  left: number;
  minWidth: number;
  side: 'top' | 'bottom';
}

function ComboboxContent({
  asChild = false,
  position = 'inline',
  sideOffset = 4,
  align = 'start',
  style,
  children,
  ...props
}: ComboboxContentProps) {
  const ctx = useComboboxContext('Combobox.Content');
  const [coords, setCoords] = useState<PopperCoords>({
    top: 0,
    left: 0,
    minWidth: 0,
    side: 'bottom',
  });

  useIsomorphicLayoutEffect(() => {
    if (!ctx.open || position !== 'popper') return;

    const updatePosition = () => {
      const anchorEl = ctx.containerRef.current ?? ctx.inputRef.current;
      if (!anchorEl) return;

      const anchorRect = anchorEl.getBoundingClientRect();
      const contentEl = ctx.contentRef.current;
      const contentHeight = contentEl?.offsetHeight ?? 0;
      const contentWidth = contentEl?.offsetWidth ?? anchorRect.width;

      const computed = computePopoverCoords({
        triggerRect: anchorRect,
        contentWidth,
        contentHeight,
        preferredSide: 'bottom',
        align,
        sideOffset,
      });

      setCoords({
        top: computed.top,
        left: computed.left,
        minWidth: anchorRect.width,
        side: computed.side === 'top' ? 'top' : 'bottom',
      });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [align, ctx.containerRef, ctx.inputRef, ctx.open, ctx.contentRef, ctx.visibleItems.length, position, sideOffset]);

  if (!ctx.open) {
    return null;
  }

  const positionStyle: CSSProperties =
    position === 'popper'
      ? {
          position: 'fixed',
          top: coords.top,
          left: coords.left,
          minWidth: coords.minWidth,
        }
      : {
          position: 'absolute',
          top: '100%',
          left: 0,
          right: 0,
          marginTop: sideOffset,
        };

  const contentProps = {
    ...props,
    ref: composeRefs(ctx.contentRef),
    id: ctx.listboxId,
    role: 'listbox' as const,
    'aria-multiselectable': ctx.multiple || undefined,
    'data-state': 'open' as const,
    'data-side': position === 'popper' ? coords.side : 'bottom',
    style: {
      ...positionStyle,
      ...style,
    },
  };

  if (asChild) {
    return <Slot {...(contentProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }

  return <div {...contentProps}>{children}</div>;
}

function ComboboxItem({
  value,
  label,
  disabled = false,
  asChild = false,
  onClick,
  onMouseEnter,
  onMouseDown,
  children,
  ...props
}: ComboboxItemProps) {
  const {
    registerItem,
    isItemVisible,
    selectedValues,
    highlightedValue,
    setHighlightedValue,
    selectValue,
  } = useComboboxContext('Combobox.Item');
  const itemId = useId();
  const resolvedLabel = label ?? (typeof children === 'string' ? children : value);

  useEffect(() => {
    return registerItem({
      id: itemId,
      value,
      label: resolvedLabel,
      disabled,
    });
  }, [disabled, itemId, registerItem, resolvedLabel, value]);

  if (!isItemVisible(value)) {
    return null;
  }

  const isSelected = selectedValues.includes(value);
  const isHighlighted = highlightedValue === value;

  const itemProps = {
    ...props,
    id: props.id ?? itemId,
    role: 'option' as const,
    'aria-selected': isSelected,
    'aria-disabled': disabled || undefined,
    'data-selected': isSelected ? ('' as const) : undefined,
    'data-highlighted': isHighlighted ? ('' as const) : undefined,
    'data-disabled': disabled ? ('' as const) : undefined,
    onMouseDown: composeEventHandlers(onMouseDown, (event) => {
      event.preventDefault();
    }),
    onMouseEnter: composeEventHandlers(onMouseEnter, () => {
      if (!disabled) {
        setHighlightedValue(value);
      }
    }),
    onClick: composeEventHandlers(onClick, () => {
      if (!disabled) {
        selectValue(value);
      }
    }),
  };

  if (asChild) {
    return <Slot {...(itemProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }

  return <div {...itemProps}>{children}</div>;
}

function ComboboxEmpty({ children, ...props }: ComboboxEmptyProps) {
  const ctx = useComboboxContext('Combobox.Empty');
  if (ctx.visibleItems.length > 0) {
    return null;
  }
  return (
    <div role="status" {...props}>
      {children}
    </div>
  );
}

/**
 * Unstyled Compound Combobox primitives with `role="combobox"`, search filtering,
 * single/multi-select, Field integration, and ArrowUp/Down/Home/End/Enter/Escape navigation.
 */
export const Combobox = {
  Root: ComboboxRoot,
  Input: ComboboxInput,
  Trigger: ComboboxTrigger,
  Portal: ComboboxPortal,
  Content: ComboboxContent,
  Item: ComboboxItem,
  Empty: ComboboxEmpty,
};
