'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ButtonHTMLAttributes, HTMLAttributes, KeyboardEvent, Ref } from 'react';
import { Slot } from '@headless/ui/shared/Slot';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { composeRefs } from '@headless/ui/shared/composeRefs';
import { createStrictContext } from '@headless/ui/shared/createStrictContext';
import type {
  RadioGroupIndicatorProps,
  RadioGroupItemProps,
  RadioGroupRootProps,
} from './radioGroup.types';
import { useRadioGroup } from './useRadioGroup';

interface RegisteredRadioItem {
  value: string;
  node: HTMLElement;
  disabled: boolean;
}

interface RadioGroupContextValue {
  value: string | undefined;
  setValue: (next: string) => void;
  disabled: boolean;
  required: boolean;
  name?: string;
  loop: boolean;
  firstEnabledValue: string | undefined;
  registerItem: (itemValue: string, node: HTMLElement | null, disabled: boolean) => () => void;
  getItemProps: (
    itemValue: string,
    options?: { disabled?: boolean },
    props?: ButtonHTMLAttributes<HTMLButtonElement>,
  ) => ButtonHTMLAttributes<HTMLButtonElement> & { tabIndex: number };
}

interface RadioGroupItemContextValue {
  checked: boolean;
  disabled: boolean;
}

const [RadioGroupProvider, useRadioGroupContext] =
  createStrictContext<RadioGroupContextValue>('RadioGroup.Root');

const [RadioItemProvider, useRadioItemContext] =
  createStrictContext<RadioGroupItemContextValue>('RadioGroup.Item');

function sortItemsByDomOrder(entries: RegisteredRadioItem[]): RegisteredRadioItem[] {
  return [...entries].sort((a, b) => {
    if (a.node === b.node) return 0;
    const pos = a.node.compareDocumentPosition(b.node);
    if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
    if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
    return 0;
  });
}

function RadioGroupRoot({
  value: valueProp,
  defaultValue,
  onValueChange,
  orientation = 'vertical',
  disabled = false,
  required = false,
  name,
  loop = true,
  asChild = false,
  onKeyDown,
  children,
  ...props
}: RadioGroupRootProps) {
  const itemsRef = useRef<Map<string, RegisteredRadioItem>>(new Map());
  const [firstEnabledValue, setFirstEnabledValue] = useState<string | undefined>(undefined);

  const { value, setValue, getRootProps, getItemProps } = useRadioGroup({
    value: valueProp,
    defaultValue,
    onValueChange,
    orientation,
    disabled,
    required,
    name,
    loop,
  });

  const syncFirstEnabled = useCallback(() => {
    const enabled = sortItemsByDomOrder(
      Array.from(itemsRef.current.values()).filter((item) => !item.disabled),
    );
    const nextFirst = enabled[0]?.value;
    setFirstEnabledValue((prev) => (prev === nextFirst ? prev : nextFirst));
  }, []);

  const registerItem = useCallback(
    (itemValue: string, node: HTMLElement | null, itemDisabled: boolean) => {
      if (!node) {
        return () => {};
      }
      itemsRef.current.set(itemValue, { value: itemValue, node, disabled: itemDisabled });
      syncFirstEnabled();

      return () => {
        const current = itemsRef.current.get(itemValue);
        if (current?.node === node) {
          itemsRef.current.delete(itemValue);
          syncFirstEnabled();
        }
      };
    },
    [syncFirstEnabled],
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      const enabled = sortItemsByDomOrder(
        Array.from(itemsRef.current.values()).filter((item) => !item.disabled),
      );
      if (enabled.length === 0) return;

      const active = document.activeElement as HTMLElement | null;
      const currentIndex = enabled.findIndex((item) => item.node === active);
      if (currentIndex === -1) return;

      let targetIndex: number | null = null;
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        targetIndex =
          currentIndex + 1 < enabled.length
            ? currentIndex + 1
            : loop
              ? 0
              : currentIndex;
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        targetIndex =
          currentIndex - 1 >= 0
            ? currentIndex - 1
            : loop
              ? enabled.length - 1
              : currentIndex;
      }

      if (targetIndex === null) return;
      const nextItem = enabled[targetIndex];
      if (!nextItem) return;

      event.preventDefault();
      nextItem.node.focus();
      setValue(nextItem.value);
    },
    [loop, setValue],
  );

  const contextValue = useMemo<RadioGroupContextValue>(
    () => ({
      value,
      setValue,
      disabled,
      required,
      name,
      loop,
      firstEnabledValue,
      registerItem,
      getItemProps,
    }),
    [
      disabled,
      firstEnabledValue,
      getItemProps,
      loop,
      name,
      registerItem,
      required,
      setValue,
      value,
    ],
  );

  const rootProps = getRootProps({
    ...props,
    onKeyDown: composeEventHandlers(onKeyDown, handleKeyDown),
  });

  return (
    <RadioGroupProvider value={contextValue}>
      {asChild ? (
        <Slot {...(rootProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>
      ) : (
        <div {...rootProps}>{children}</div>
      )}
    </RadioGroupProvider>
  );
}

function RadioGroupItem({
  value: itemValue,
  disabled = false,
  asChild = false,
  children,
  ref,
  ...props
}: RadioGroupItemProps) {
  const ctx = useRadioGroupContext('RadioGroup.Item');
  const localRef = useRef<HTMLButtonElement | null>(null);
  const resolvedDisabled = ctx.disabled || disabled;
  const isChecked = ctx.value === itemValue;

  useEffect(
    () => ctx.registerItem(itemValue, localRef.current, resolvedDisabled),
    [ctx, itemValue, resolvedDisabled],
  );

  const rawProps = ctx.getItemProps(itemValue, { disabled: resolvedDisabled }, props);
  const fallbackTabIndex =
    ctx.value === undefined && !resolvedDisabled && ctx.firstEnabledValue === itemValue
      ? 0
      : rawProps.tabIndex;

  const itemProps = {
    ...rawProps,
    tabIndex: fallbackTabIndex,
    ref: composeRefs(localRef, ref),
  };

  const itemContextValue = useMemo<RadioGroupItemContextValue>(
    () => ({
      checked: isChecked,
      disabled: resolvedDisabled,
    }),
    [isChecked, resolvedDisabled],
  );

  return (
    <RadioItemProvider value={itemContextValue}>
      {asChild ? (
        <Slot {...(itemProps as HTMLAttributes<HTMLElement>)} ref={itemProps.ref as Ref<HTMLElement>}>
          {children}
        </Slot>
      ) : (
        <button {...itemProps}>{children}</button>
      )}
      {ctx.name !== undefined && (
        <input
          type="radio"
          hidden
          readOnly
          tabIndex={-1}
          aria-hidden="true"
          name={ctx.name}
          value={itemValue}
          checked={isChecked}
          disabled={resolvedDisabled}
          required={ctx.required}
        />
      )}
    </RadioItemProvider>
  );
}

function RadioGroupIndicator({
  asChild = false,
  forceMount = false,
  children,
  ...props
}: RadioGroupIndicatorProps) {
  const ctx = useRadioItemContext('RadioGroup.Indicator');
  if (!ctx.checked && !forceMount) {
    return null;
  }

  const indicatorProps = {
    ...props,
    'data-state': (ctx.checked ? 'checked' : 'unchecked') as 'checked' | 'unchecked',
    'data-disabled': ctx.disabled ? ('' as const) : undefined,
  };

  if (asChild) {
    return <Slot {...(indicatorProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }

  return <span {...indicatorProps}>{children}</span>;
}

/** Unstyled Compound RadioGroup primitives with WAI-ARIA arrow-key selection and roving tabIndex. */
export const RadioGroup = {
  Root: RadioGroupRoot,
  Item: RadioGroupItem,
  Indicator: RadioGroupIndicator,
};
