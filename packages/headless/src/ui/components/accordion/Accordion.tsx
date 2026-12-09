'use client';

import { useCallback, useEffect, useId, useMemo, useRef } from 'react';
import type { HTMLAttributes, KeyboardEvent } from 'react';
import { Slot } from '@headless/ui/shared/Slot';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { composeRefs } from '@headless/ui/shared/composeRefs';
import { createStrictContext } from '@headless/ui/shared/createStrictContext';
import { useControllableState } from '@headless/ui/shared/useControllableState';
import type {
  AccordionContentProps,
  AccordionHeaderProps,
  AccordionItemProps,
  AccordionRootProps,
  AccordionTriggerProps,
} from './accordion.types';
import { normalizeAccordionValues, sortElementsByDomOrder } from './useAccordion';

interface AccordionRootContextValue {
  baseId: string;
  disabled: boolean;
  isItemOpen: (itemValue: string) => boolean;
  toggleItem: (itemValue: string, itemDisabled?: boolean) => void;
  registerTrigger: (itemValue: string, el: HTMLButtonElement | null) => () => void;
  focusRelativeTrigger: (currentEl: HTMLButtonElement, key: string) => void;
}

interface AccordionItemContextValue {
  value: string;
  open: boolean;
  disabled: boolean;
  triggerId: string;
  contentId: string;
}

const [AccordionRootProvider, useAccordionRootContext] =
  createStrictContext<AccordionRootContextValue>('Accordion.Root');

const [AccordionItemProvider, useAccordionItemContext] =
  createStrictContext<AccordionItemContextValue>('Accordion.Item');

function AccordionRoot({
  children,
  type = 'single',
  collapsible = true,
  value: valueProp,
  defaultValue,
  onValueChange,
  disabled = false,
  ...props
}: AccordionRootProps) {
  const baseId = useId();
  const triggersRef = useRef<Map<string, HTMLButtonElement>>(new Map());

  const [rawValue, setRawValue] = useControllableState<string | ReadonlyArray<string> | undefined>({
    prop: valueProp,
    defaultProp: defaultValue,
    onChange: (next) => {
      if (next !== undefined) {
        onValueChange?.(next as string | string[]);
      }
    },
  });

  const openValues = useMemo(() => normalizeAccordionValues(rawValue, type), [rawValue, type]);

  const isItemOpen = useCallback(
    (itemValue: string) => openValues.includes(itemValue),
    [openValues],
  );

  const toggleItem = useCallback(
    (itemValue: string, itemDisabled = false) => {
      if (disabled || itemDisabled) return;
      const currentlyOpen = openValues.includes(itemValue);

      if (type === 'multiple') {
        const nextList = currentlyOpen
          ? openValues.filter((entry) => entry !== itemValue)
          : [...openValues, itemValue];
        setRawValue(nextList);
        return;
      }

      if (currentlyOpen) {
        if (collapsible) {
          setRawValue('');
        }
      } else {
        setRawValue(itemValue);
      }
    },
    [collapsible, disabled, openValues, setRawValue, type],
  );

  const registerTrigger = useCallback((itemValue: string, el: HTMLButtonElement | null) => {
    if (el) {
      triggersRef.current.set(itemValue, el);
    } else {
      triggersRef.current.delete(itemValue);
    }
    return () => {
      triggersRef.current.delete(itemValue);
    };
  }, []);

  const focusRelativeTrigger = useCallback((currentEl: HTMLButtonElement, key: string) => {
    const enabled = sortElementsByDomOrder(
      Array.from(triggersRef.current.values()).filter((el) => !el.disabled),
    );
    if (enabled.length === 0) return;
    const currentIndex = enabled.indexOf(currentEl);
    let nextIndex = currentIndex;

    if (key === 'ArrowDown') {
      nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % enabled.length;
    } else if (key === 'ArrowUp') {
      nextIndex =
        currentIndex < 0 ? enabled.length - 1 : (currentIndex - 1 + enabled.length) % enabled.length;
    } else if (key === 'Home') {
      nextIndex = 0;
    } else if (key === 'End') {
      nextIndex = enabled.length - 1;
    }

    enabled[nextIndex]?.focus();
  }, []);

  const contextValue = useMemo<AccordionRootContextValue>(
    () => ({
      baseId,
      disabled,
      isItemOpen,
      toggleItem,
      registerTrigger,
      focusRelativeTrigger,
    }),
    [baseId, disabled, focusRelativeTrigger, isItemOpen, registerTrigger, toggleItem],
  );

  return (
    <AccordionRootProvider value={contextValue}>
      <div data-orientation="vertical" {...props}>
        {children}
      </div>
    </AccordionRootProvider>
  );
}

function AccordionItem({
  value,
  disabled: disabledProp = false,
  asChild = false,
  children,
  ...props
}: AccordionItemProps) {
  const { baseId, disabled: rootDisabled, isItemOpen } = useAccordionRootContext('Accordion.Item');
  const open = isItemOpen(value);
  const disabled = Boolean(rootDisabled || disabledProp);

  const triggerId = `${baseId}-trigger-${value}`;
  const contentId = `${baseId}-content-${value}`;

  const itemContext = useMemo<AccordionItemContextValue>(
    () => ({
      value,
      open,
      disabled,
      triggerId,
      contentId,
    }),
    [contentId, disabled, open, triggerId, value],
  );

  const itemProps = {
    ...props,
    'data-state': (open ? 'open' : 'closed') as 'open' | 'closed',
    'data-disabled': disabled ? ('' as const) : undefined,
  };

  return (
    <AccordionItemProvider value={itemContext}>
      {asChild ? <Slot {...itemProps}>{children}</Slot> : <div {...itemProps}>{children}</div>}
    </AccordionItemProvider>
  );
}

function AccordionHeader({ asChild = false, children, ...props }: AccordionHeaderProps) {
  const { open, disabled } = useAccordionItemContext('Accordion.Header');

  const headerProps = {
    ...props,
    'data-state': (open ? 'open' : 'closed') as 'open' | 'closed',
    'data-disabled': disabled ? ('' as const) : undefined,
  };

  if (asChild) {
    return <Slot {...headerProps}>{children}</Slot>;
  }

  return <h3 {...headerProps}>{children}</h3>;
}

function AccordionTrigger({
  asChild = false,
  disabled: disabledProp,
  onClick,
  onKeyDown,
  children,
  ...props
}: AccordionTriggerProps) {
  const { toggleItem, registerTrigger, focusRelativeTrigger } =
    useAccordionRootContext('Accordion.Trigger');
  const { value, open, disabled: itemDisabled, triggerId, contentId } =
    useAccordionItemContext('Accordion.Trigger');

  const disabled = Boolean(itemDisabled || disabledProp);
  const localRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    return registerTrigger(value, localRef.current);
  }, [registerTrigger, value]);

  const triggerProps = {
    ...props,
    ref: composeRefs(localRef),
    id: props.id ?? triggerId,
    type: 'button' as const,
    disabled,
    'aria-expanded': open,
    'aria-controls': contentId,
    'data-state': (open ? 'open' : 'closed') as 'open' | 'closed',
    'data-disabled': disabled ? ('' as const) : undefined,
    onClick: composeEventHandlers(onClick, () => {
      toggleItem(value, disabled);
    }),
    onKeyDown: composeEventHandlers(onKeyDown, (event: KeyboardEvent<HTMLButtonElement>) => {
      if (
        event.key === 'ArrowDown' ||
        event.key === 'ArrowUp' ||
        event.key === 'Home' ||
        event.key === 'End'
      ) {
        event.preventDefault();
        focusRelativeTrigger(event.currentTarget, event.key);
      }
    }),
  };

  if (asChild) {
    return <Slot {...(triggerProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }

  return <button {...triggerProps}>{children}</button>;
}

function AccordionContent({ asChild = false, children, ...props }: AccordionContentProps) {
  const { open, disabled, triggerId, contentId } = useAccordionItemContext('Accordion.Content');

  const contentProps = {
    ...props,
    id: props.id ?? contentId,
    role: 'region' as const,
    'aria-labelledby': props['aria-labelledby'] ?? triggerId,
    hidden: !open,
    'data-state': (open ? 'open' : 'closed') as 'open' | 'closed',
    'data-disabled': disabled ? ('' as const) : undefined,
  };

  if (asChild) {
    return <Slot {...contentProps}>{children}</Slot>;
  }

  return <div {...contentProps}>{children}</div>;
}

/**
 * Unstyled Compound Accordion primitives supporting single/multiple expansion,
 * collapsible guard, and ArrowUp/ArrowDown/Home/End keyboard navigation.
 */
export const Accordion = {
  Root: AccordionRoot,
  Item: AccordionItem,
  Header: AccordionHeader,
  Trigger: AccordionTrigger,
  Content: AccordionContent,
};
