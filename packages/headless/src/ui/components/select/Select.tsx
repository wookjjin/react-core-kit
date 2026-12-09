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
import type { CSSProperties, HTMLAttributes, KeyboardEvent, RefObject } from 'react';
import { Portal } from '@headless/ui/shared/Portal';
import { Slot } from '@headless/ui/shared/Slot';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { composeRefs } from '@headless/ui/shared/composeRefs';
import { createStrictContext } from '@headless/ui/shared/createStrictContext';
import { useControllableState } from '@headless/ui/shared/useControllableState';
import { useDismissableLayer } from '@headless/ui/shared/useDismissableLayer';
import type {
  SelectContentProps,
  SelectItemProps,
  SelectPortalProps,
  SelectRootProps,
  SelectTriggerProps,
  SelectValueProps,
} from './select.types';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

interface RegisteredItem {
  value: string;
  label: string;
  disabled: boolean;
}

interface SelectContextValue {
  baseId: string;
  listboxId: string;
  open: boolean;
  setOpen: (next: boolean) => void;
  value: string | undefined;
  selectValue: (value: string) => void;
  disabled: boolean;
  highlightedValue: string | undefined;
  setHighlightedValue: (value: string | undefined) => void;
  registerItem: (item: RegisteredItem) => () => void;
  items: ReadonlyArray<RegisteredItem>;
  labelsByValue: Readonly<Record<string, string>>;
  containerRef: RefObject<HTMLDivElement | null>;
  triggerRef: RefObject<HTMLElement | null>;
  contentRef: RefObject<HTMLDivElement | null>;
}

const [SelectProvider, useSelectContext] = createStrictContext<SelectContextValue>('Select.Root');

function SelectRoot({
  children,
  value: valueProp,
  defaultValue,
  onValueChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  className,
}: SelectRootProps) {
  const baseId = useId();
  const listboxId = `${baseId}-listbox`;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const ignoreRefs = useMemo(() => [contentRef], []);
  const [items, setItems] = useState<RegisteredItem[]>([]);
  const [labelsByValue, setLabelsByValue] = useState<Record<string, string>>({});

  const [value, setValue] = useControllableState<string | undefined>({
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

  const [highlightedValue, setHighlightedValue] = useState<string | undefined>(value);

  const registerItem = useCallback((item: RegisteredItem) => {
    setLabelsByValue((prev) =>
      prev[item.value] === item.label ? prev : { ...prev, [item.value]: item.label },
    );
    setItems((prev) => {
      const exists = prev.some((entry) => entry.value === item.value);
      if (exists) {
        return prev.map((entry) => (entry.value === item.value ? item : entry));
      }
      return [...prev, item];
    });
    return () => {
      setItems((prev) => prev.filter((entry) => entry.value !== item.value));
    };
  }, []);

  const setOpen = useCallback(
    (next: boolean) => {
      if (disabled && next) return;
      if (next) {
        const enabled = items.filter((item) => !item.disabled);
        if (enabled.length > 0) {
          const preferred = enabled.find((item) => item.value === value) ?? enabled[0];
          setHighlightedValue(preferred?.value);
        } else {
          setHighlightedValue(value);
        }
      }
      setOpenState(next);
    },
    [disabled, items, setOpenState, value],
  );

  useEffect(() => {
    if (!open) return;
    const enabled = items.filter((item) => !item.disabled);
    if (enabled.length === 0) return;

    const isHighlightedValid =
      highlightedValue !== undefined &&
      enabled.some((item) => item.value === highlightedValue);

    if (!isHighlightedValid) {
      const preferred = enabled.find((item) => item.value === value) ?? enabled[0];
      setHighlightedValue(preferred?.value);
    }
  }, [highlightedValue, items, open, value]);

  const selectValue = useCallback(
    (nextValue: string) => {
      const target = items.find((item) => item.value === nextValue);
      if (target?.disabled) return;
      setValue(nextValue);
      setOpenState(false);
    },
    [items, setOpenState, setValue],
  );

  useDismissableLayer({
    enabled: open,
    containerRef,
    ignoreRefs,
    onDismiss: () => setOpenState(false),
  });

  const contextValue = useMemo<SelectContextValue>(
    () => ({
      baseId,
      listboxId,
      open,
      setOpen,
      value,
      selectValue,
      disabled,
      highlightedValue,
      setHighlightedValue,
      registerItem,
      items,
      labelsByValue,
      containerRef,
      triggerRef,
      contentRef,
    }),
    [
      baseId,
      disabled,
      highlightedValue,
      items,
      labelsByValue,
      listboxId,
      open,
      registerItem,
      selectValue,
      setOpen,
      value,
    ],
  );

  return (
    <SelectProvider value={contextValue}>
      <div
        ref={containerRef}
        className={className}
        data-state={open ? 'open' : 'closed'}
        data-disabled={disabled ? '' : undefined}
      >
        {children}
      </div>
    </SelectProvider>
  );
}

function SelectTrigger({
  asChild = false,
  onClick,
  onKeyDown,
  children,
  ...props
}: SelectTriggerProps) {
  const ctx = useSelectContext('Select.Trigger');
  const enabledItems = useMemo(() => ctx.items.filter((item) => !item.disabled), [ctx.items]);

  const moveHighlight = (step: 1 | -1) => {
    if (enabledItems.length === 0) return;
    const currentIndex = enabledItems.findIndex((item) => item.value === ctx.highlightedValue);
    const nextIndex =
      currentIndex === -1
        ? step === 1
          ? 0
          : enabledItems.length - 1
        : (currentIndex + step + enabledItems.length) % enabledItems.length;
    ctx.setHighlightedValue(enabledItems[nextIndex]?.value);
  };

  const sharedProps = {
    ...props,
    ref: composeRefs(ctx.triggerRef as RefObject<HTMLButtonElement | null>),
    type: 'button' as const,
    role: 'combobox' as const,
    'aria-haspopup': 'listbox' as const,
    'aria-expanded': ctx.open,
    'aria-controls': ctx.listboxId,
    disabled: ctx.disabled,
    'data-state': (ctx.open ? 'open' : 'closed') as 'open' | 'closed',
    'data-disabled': ctx.disabled ? ('' as const) : undefined,
    onClick: composeEventHandlers(onClick, () => {
      ctx.setOpen(!ctx.open);
    }),
    onKeyDown: composeEventHandlers(onKeyDown, (event: KeyboardEvent<HTMLButtonElement>) => {
      if (ctx.disabled) return;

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
          if (ctx.open && enabledItems.length > 0) {
            event.preventDefault();
            ctx.setHighlightedValue(enabledItems[0]?.value);
          }
          break;
        case 'End':
          if (ctx.open && enabledItems.length > 0) {
            event.preventDefault();
            ctx.setHighlightedValue(enabledItems[enabledItems.length - 1]?.value);
          }
          break;
        case 'Enter':
        case ' ':
          event.preventDefault();
          if (!ctx.open) {
            ctx.setOpen(true);
          } else if (ctx.highlightedValue !== undefined) {
            ctx.selectValue(ctx.highlightedValue);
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

  return <button {...sharedProps}>{children}</button>;
}

function SelectValue({ placeholder, children }: SelectValueProps) {
  const ctx = useSelectContext('Select.Value');
  const selected = ctx.items.find((item) => item.value === ctx.value);
  const cachedLabel = ctx.value !== undefined ? ctx.labelsByValue[ctx.value] : undefined;
  return <span>{children ?? selected?.label ?? cachedLabel ?? ctx.value ?? placeholder ?? ''}</span>;
}

function SelectPortal({ children, container, disabled }: SelectPortalProps) {
  const ctx = useSelectContext('Select.Portal');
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

function SelectContent({
  asChild = false,
  position = 'inline',
  sideOffset = 4,
  align = 'start',
  style,
  children,
  ...props
}: SelectContentProps) {
  const ctx = useSelectContext('Select.Content');
  const [coords, setCoords] = useState<PopperCoords>({
    top: 0,
    left: 0,
    minWidth: 0,
    side: 'bottom',
  });

  useIsomorphicLayoutEffect(() => {
    if (!ctx.open || position !== 'popper') return;

    const updatePosition = () => {
      const triggerEl = ctx.triggerRef.current;
      if (!triggerEl) return;

      const triggerRect = triggerEl.getBoundingClientRect();
      const contentEl = ctx.contentRef.current;
      const contentHeight = contentEl?.offsetHeight ?? 0;
      const contentWidth = contentEl?.offsetWidth ?? triggerRect.width;

      const spaceBelow = window.innerHeight - triggerRect.bottom;
      const spaceAbove = triggerRect.top;
      const flipToTop =
        contentHeight > 0 && spaceBelow < contentHeight + sideOffset && spaceAbove > spaceBelow;
      const side: 'top' | 'bottom' = flipToTop ? 'top' : 'bottom';

      const top = flipToTop
        ? Math.max(8, triggerRect.top - contentHeight - sideOffset)
        : triggerRect.bottom + sideOffset;
      const effectiveWidth = Math.max(contentWidth, triggerRect.width);
      const rawLeft =
        align === 'end' ? triggerRect.right - effectiveWidth : triggerRect.left;
      const maxLeft = Math.max(8, window.innerWidth - effectiveWidth - 8);
      const left = Math.min(Math.max(8, rawLeft), maxLeft);

      setCoords({
        top,
        left,
        minWidth: triggerRect.width,
        side,
      });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, { capture: true, passive: true });
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, { capture: true });
    };
  }, [align, ctx.contentRef, ctx.open, ctx.triggerRef, position, sideOffset]);

  if (!ctx.open) {
    return null;
  }

  const popperStyle: CSSProperties | undefined =
    position === 'popper'
      ? {
          position: 'fixed',
          top: coords.top,
          left: coords.left,
          minWidth: coords.minWidth > 0 ? coords.minWidth : undefined,
          ...style,
        }
      : style;

  const contentProps = {
    ...props,
    style: popperStyle,
    ref: composeRefs(ctx.contentRef),
    id: ctx.listboxId,
    role: 'listbox' as const,
    tabIndex: -1,
    'data-state': 'open' as const,
    'data-side': position === 'popper' ? coords.side : undefined,
  };

  if (asChild) {
    return <Slot {...(contentProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }

  return <div {...contentProps}>{children}</div>;
}

function SelectItem({
  value,
  label,
  disabled = false,
  asChild = false,
  onClick,
  onMouseEnter,
  children,
  ...props
}: SelectItemProps) {
  const { registerItem, value: selectedValue, highlightedValue, setHighlightedValue, selectValue } =
    useSelectContext('Select.Item');
  const resolvedLabel = label ?? (typeof children === 'string' ? children : value);

  useEffect(() => {
    return registerItem({ value, label: resolvedLabel, disabled });
  }, [disabled, registerItem, resolvedLabel, value]);

  const isSelected = selectedValue === value;
  const isHighlighted = highlightedValue === value;

  const itemProps = {
    ...props,
    role: 'option' as const,
    'aria-selected': isSelected,
    'aria-disabled': disabled || undefined,
    'data-selected': isSelected ? ('' as const) : undefined,
    'data-highlighted': isHighlighted ? ('' as const) : undefined,
    'data-disabled': disabled ? ('' as const) : undefined,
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
    return <Slot {...itemProps}>{children}</Slot>;
  }

  return <div {...itemProps}>{children}</div>;
}

/** Unstyled Compound Select primitives powered by shared Slot, Portal, and DismissableLayer. */
export const Select = {
  Root: SelectRoot,
  Trigger: SelectTrigger,
  Value: SelectValue,
  Portal: SelectPortal,
  Content: SelectContent,
  Item: SelectItem,
};
