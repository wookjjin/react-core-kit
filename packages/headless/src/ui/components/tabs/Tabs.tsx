'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ButtonHTMLAttributes, HTMLAttributes, KeyboardEvent, Ref } from 'react';
import { Slot } from '@headless/ui/shared/Slot';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { composeRefs } from '@headless/ui/shared/composeRefs';
import { createStrictContext } from '@headless/ui/shared/createStrictContext';
import type {
  TabsActivationMode,
  TabsContentProps,
  TabsListProps,
  TabsOrientation,
  TabsRootProps,
  TabsTriggerProps,
} from './tabs.types';
import { useTabs } from './useTabs';

interface RegisteredTrigger {
  value: string;
  node: HTMLElement;
  disabled: boolean;
}

interface TabsContextValue {
  value: string | undefined;
  setValue: (next: string) => void;
  orientation: TabsOrientation;
  activationMode: TabsActivationMode;
  loop: boolean;
  firstEnabledValue: string | undefined;
  registerTrigger: (tabValue: string, node: HTMLElement | null, disabled: boolean) => () => void;
  getEnabledTriggers: () => RegisteredTrigger[];
  getListProps: (props?: HTMLAttributes<HTMLDivElement>) => HTMLAttributes<HTMLDivElement>;
  getTriggerProps: (
    tabValue: string,
    options?: { disabled?: boolean },
    props?: ButtonHTMLAttributes<HTMLButtonElement>,
  ) => ButtonHTMLAttributes<HTMLButtonElement> & {
    tabIndex: number;
  };
  getContentProps: (
    tabValue: string,
    props?: HTMLAttributes<HTMLDivElement>,
  ) => HTMLAttributes<HTMLDivElement>;
}

const [TabsProvider, useTabsContext] = createStrictContext<TabsContextValue>('Tabs.Root');

function sortTriggersByDomOrder(entries: RegisteredTrigger[]): RegisteredTrigger[] {
  return [...entries].sort((a, b) => {
    if (a.node === b.node) return 0;
    const pos = a.node.compareDocumentPosition(b.node);
    if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
    if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
    return 0;
  });
}

function TabsRoot({
  value: valueProp,
  defaultValue,
  onValueChange,
  orientation = 'horizontal',
  activationMode = 'automatic',
  loop = true,
  asChild = false,
  children,
  ...props
}: TabsRootProps) {
  const triggersRef = useRef<Map<string, RegisteredTrigger>>(new Map());
  const [firstEnabledValue, setFirstEnabledValue] = useState<string | undefined>(undefined);

  const {
    value,
    setValue,
    getListProps,
    getTriggerProps,
    getContentProps,
  } = useTabs({
    value: valueProp,
    defaultValue,
    onValueChange,
    orientation,
    activationMode,
    loop,
  });

  const syncFirstEnabled = useCallback(() => {
    const enabled = sortTriggersByDomOrder(
      Array.from(triggersRef.current.values()).filter((item) => !item.disabled),
    );
    const nextFirst = enabled[0]?.value;
    setFirstEnabledValue((prev) => (prev === nextFirst ? prev : nextFirst));
  }, []);

  const registerTrigger = useCallback(
    (tabValue: string, node: HTMLElement | null, disabled: boolean) => {
      if (!node) {
        return () => {};
      }
      triggersRef.current.set(tabValue, { value: tabValue, node, disabled });
      syncFirstEnabled();

      return () => {
        const current = triggersRef.current.get(tabValue);
        if (current?.node === node) {
          triggersRef.current.delete(tabValue);
          syncFirstEnabled();
        }
      };
    },
    [syncFirstEnabled],
  );

  const getEnabledTriggers = useCallback(() => {
    return sortTriggersByDomOrder(
      Array.from(triggersRef.current.values()).filter((item) => !item.disabled),
    );
  }, []);

  const contextValue = useMemo<TabsContextValue>(
    () => ({
      value,
      setValue,
      orientation,
      activationMode,
      loop,
      firstEnabledValue,
      registerTrigger,
      getEnabledTriggers,
      getListProps,
      getTriggerProps: (tabValue, triggerOptions, triggerProps) =>
        getTriggerProps(tabValue, triggerOptions, triggerProps),
      getContentProps,
    }),
    [
      activationMode,
      firstEnabledValue,
      getContentProps,
      getEnabledTriggers,
      getListProps,
      getTriggerProps,
      loop,
      orientation,
      registerTrigger,
      setValue,
      value,
    ],
  );

  const rootProps = {
    ...props,
    'data-orientation': orientation,
  };

  return (
    <TabsProvider value={contextValue}>
      {asChild ? <Slot {...rootProps}>{children}</Slot> : <div {...rootProps}>{children}</div>}
    </TabsProvider>
  );
}

function TabsList({ asChild = false, onKeyDown, children, ...props }: TabsListProps) {
  const ctx = useTabsContext('Tabs.List');

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      const enabled = ctx.getEnabledTriggers();
      if (enabled.length === 0) return;

      const currentTarget = event.target as HTMLElement | null;
      const currentIndex = enabled.findIndex((item) => item.node === currentTarget);
      if (currentIndex === -1) return;

      const nextKey = ctx.orientation === 'horizontal' ? 'ArrowRight' : 'ArrowDown';
      const prevKey = ctx.orientation === 'horizontal' ? 'ArrowLeft' : 'ArrowUp';

      let targetIndex: number | null = null;
      if (event.key === nextKey) {
        targetIndex =
          currentIndex + 1 < enabled.length
            ? currentIndex + 1
            : ctx.loop
              ? 0
              : currentIndex;
      } else if (event.key === prevKey) {
        targetIndex =
          currentIndex - 1 >= 0
            ? currentIndex - 1
            : ctx.loop
              ? enabled.length - 1
              : currentIndex;
      } else if (event.key === 'Home') {
        targetIndex = 0;
      } else if (event.key === 'End') {
        targetIndex = enabled.length - 1;
      }

      if (targetIndex === null) return;
      const nextTrigger = enabled[targetIndex];
      if (!nextTrigger) return;

      event.preventDefault();
      nextTrigger.node.focus();
      if (ctx.activationMode === 'automatic') {
        ctx.setValue(nextTrigger.value);
      }
    },
    [ctx],
  );

  const listProps = ctx.getListProps({
    ...props,
    onKeyDown: composeEventHandlers(onKeyDown, handleKeyDown),
  });

  if (asChild) {
    return <Slot {...(listProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }

  return <div {...listProps}>{children}</div>;
}

function TabsTrigger({
  value,
  disabled = false,
  asChild = false,
  children,
  ref,
  ...props
}: TabsTriggerProps) {
  const ctx = useTabsContext('Tabs.Trigger');
  const localRef = useRef<HTMLButtonElement | null>(null);

  useEffect(
    () => ctx.registerTrigger(value, localRef.current, disabled),
    [ctx, disabled, value],
  );

  const rawTriggerProps = ctx.getTriggerProps(value, { disabled }, props);
  const fallbackTabIndex =
    ctx.value === undefined && !disabled && ctx.firstEnabledValue === value
      ? 0
      : rawTriggerProps.tabIndex;

  const triggerProps = {
    ...rawTriggerProps,
    tabIndex: fallbackTabIndex,
    ref: composeRefs(localRef, ref),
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

function TabsContent({
  value,
  forceMount = false,
  asChild = false,
  children,
  ...props
}: TabsContentProps) {
  const ctx = useTabsContext('Tabs.Content');
  const isActive = ctx.value === value;

  if (!isActive && !forceMount) {
    return null;
  }

  const contentProps = ctx.getContentProps(value, props);

  if (asChild) {
    return <Slot {...(contentProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }

  return <div {...contentProps}>{children}</div>;
}

/** Unstyled Compound Tabs primitives with roving focus, keyboard navigation, and WAI-ARIA wiring. */
export const Tabs = {
  Root: TabsRoot,
  List: TabsList,
  Trigger: TabsTrigger,
  Content: TabsContent,
};
