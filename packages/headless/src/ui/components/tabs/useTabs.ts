'use client';

import { useCallback, useId } from 'react';
import type { ButtonHTMLAttributes, HTMLAttributes } from 'react';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { useControllableState } from '@headless/ui/shared/useControllableState';
import type { UseTabsOptions, UseTabsReturn } from './tabs.types';

/** Manages controlled/uncontrolled Tabs state, ARIA relationships, and prop getters. */
export function useTabs(options: UseTabsOptions = {}): UseTabsReturn {
  const {
    value: valueProp,
    defaultValue,
    onValueChange,
    orientation = 'horizontal',
    activationMode = 'automatic',
    loop = true,
  } = options;

  const baseId = useId();

  const [value, setValueState] = useControllableState<string | undefined>({
    prop: valueProp,
    defaultProp: defaultValue,
    onChange: (next) => {
      if (next !== undefined) {
        onValueChange?.(next);
      }
    },
  });

  const setValue = useCallback(
    (next: string) => {
      setValueState(next);
    },
    [setValueState],
  );

  const getTriggerId = useCallback(
    (tabValue: string) => `${baseId}-tab-${tabValue}`,
    [baseId],
  );

  const getContentId = useCallback(
    (tabValue: string) => `${baseId}-panel-${tabValue}`,
    [baseId],
  );

  const getListProps = useCallback(
    (props?: HTMLAttributes<HTMLDivElement>) => ({
      ...props,
      role: 'tablist' as const,
      'aria-orientation': orientation,
      'data-orientation': orientation,
    }),
    [orientation],
  );

  const getTriggerProps = useCallback(
    (
      tabValue: string,
      triggerOptions?: { disabled?: boolean },
      props?: ButtonHTMLAttributes<HTMLButtonElement>,
    ) => {
      const disabled = Boolean(triggerOptions?.disabled || props?.disabled);
      const isActive = value === tabValue;
      return {
        ...props,
        type: 'button' as const,
        role: 'tab' as const,
        id: props?.id ?? getTriggerId(tabValue),
        disabled,
        'aria-selected': isActive,
        'aria-controls':
          props && 'aria-controls' in props ? props['aria-controls'] : getContentId(tabValue),
        tabIndex: isActive ? 0 : -1,
        'data-state': (isActive ? 'active' : 'inactive') as 'active' | 'inactive',
        'data-orientation': orientation,
        'data-disabled': disabled ? ('' as const) : undefined,
        onClick: composeEventHandlers(props?.onClick, () => {
          if (!disabled) {
            setValue(tabValue);
          }
        }),
      };
    },
    [getContentId, getTriggerId, orientation, setValue, value],
  );

  const getContentProps = useCallback(
    (tabValue: string, props?: HTMLAttributes<HTMLDivElement>) => {
      const isActive = value === tabValue;
      return {
        ...props,
        role: 'tabpanel' as const,
        id: props?.id ?? getContentId(tabValue),
        'aria-labelledby': getTriggerId(tabValue),
        tabIndex: props?.tabIndex ?? 0,
        hidden: !isActive,
        'data-state': (isActive ? 'active' : 'inactive') as 'active' | 'inactive',
        'data-orientation': orientation,
      };
    },
    [getContentId, getTriggerId, orientation, value],
  );

  return {
    value,
    setValue,
    orientation,
    activationMode,
    loop,
    getTriggerId,
    getContentId,
    getListProps,
    getTriggerProps,
    getContentProps,
  };
}
