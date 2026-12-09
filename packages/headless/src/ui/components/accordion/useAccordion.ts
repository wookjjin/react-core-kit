'use client';

import { useCallback, useId, useMemo, useRef } from 'react';
import type { ButtonHTMLAttributes, HTMLAttributes, KeyboardEvent } from 'react';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { useControllableState } from '@headless/ui/shared/useControllableState';
import type { AccordionType, UseAccordionOptions, UseAccordionReturn } from './accordion.types';

export function normalizeAccordionValues(
  raw: string | ReadonlyArray<string> | undefined,
  type: AccordionType,
): string[] {
  if (raw === undefined) return [];
  if (Array.isArray(raw)) {
    return type === 'multiple' ? [...raw] : raw[0] !== undefined ? [raw[0]] : [];
  }
  return typeof raw === 'string' && raw !== '' ? [raw] : [];
}

export function sortElementsByDomOrder(elements: HTMLButtonElement[]): HTMLButtonElement[] {
  return [...elements].sort((a, b) => {
    if (a === b) return 0;
    const pos = a.compareDocumentPosition(b);
    if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
    if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
    return 0;
  });
}

/**
 * Headless Accordion hook supporting single/multiple expansion, collapsible guard,
 * and ArrowUp/ArrowDown/Home/End keyboard navigation across enabled triggers.
 */
export function useAccordion({
  type = 'single',
  collapsible = true,
  value: valueProp,
  defaultValue,
  onValueChange,
  disabled = false,
}: UseAccordionOptions = {}): UseAccordionReturn {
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

  const getRootProps = useCallback(
    (userProps: HTMLAttributes<HTMLDivElement> = {}) => ({
      ...userProps,
      'data-orientation': 'vertical' as const,
    }),
    [],
  );

  const getTriggerProps = useCallback(
    (
      itemValue: string,
      options?: {
        disabled?: boolean;
        props?: ButtonHTMLAttributes<HTMLButtonElement>;
      },
    ) => {
      const userProps = options?.props ?? {};
      const itemDisabled = Boolean(disabled || options?.disabled || userProps.disabled);
      const open = openValues.includes(itemValue);
      const triggerId = `${baseId}-trigger-${itemValue}`;
      const contentId = `${baseId}-content-${itemValue}`;

      return {
        ...userProps,
        id: userProps.id ?? triggerId,
        type: 'button' as const,
        disabled: itemDisabled,
        'aria-expanded': open,
        'aria-controls': contentId,
        'data-state': (open ? 'open' : 'closed') as 'open' | 'closed',
        'data-disabled': itemDisabled ? ('' as const) : undefined,
        onClick: composeEventHandlers(userProps.onClick, () => {
          toggleItem(itemValue, itemDisabled);
        }),
        onKeyDown: composeEventHandlers(
          userProps.onKeyDown,
          (event: KeyboardEvent<HTMLButtonElement>) => {
            if (
              event.key === 'ArrowDown' ||
              event.key === 'ArrowUp' ||
              event.key === 'Home' ||
              event.key === 'End'
            ) {
              event.preventDefault();
              focusRelativeTrigger(event.currentTarget, event.key);
            }
          },
        ),
      };
    },
    [baseId, disabled, focusRelativeTrigger, openValues, toggleItem],
  );

  const getContentProps = useCallback(
    (
      itemValue: string,
      options?: {
        disabled?: boolean;
        props?: HTMLAttributes<HTMLDivElement>;
      },
    ) => {
      const userProps = options?.props ?? {};
      const itemDisabled = Boolean(disabled || options?.disabled);
      const open = openValues.includes(itemValue);
      const triggerId = `${baseId}-trigger-${itemValue}`;
      const contentId = `${baseId}-content-${itemValue}`;

      return {
        ...userProps,
        id: userProps.id ?? contentId,
        role: 'region' as const,
        'aria-labelledby': userProps['aria-labelledby'] ?? triggerId,
        hidden: !open,
        'data-state': (open ? 'open' : 'closed') as 'open' | 'closed',
        'data-disabled': itemDisabled ? ('' as const) : undefined,
      };
    },
    [baseId, disabled, openValues],
  );

  return {
    openValues,
    isItemOpen,
    toggleItem,
    registerTrigger,
    getRootProps,
    getTriggerProps,
    getContentProps,
  };
}
