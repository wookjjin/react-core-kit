'use client';

import type { ReactNode } from 'react';
import {
  Tabs as HeadlessTabs,
  type TabsActivationMode,
  type TabsOrientation,
} from '@repo/headless/ui/tabs';
import styles from './Tabs.module.css';

export type TabsVariant = 'underline' | 'pill';

export interface CoreTabItem {
  value: string;
  label: ReactNode;
  content?: ReactNode;
  disabled?: boolean;
}

export interface TabsProps {
  items: ReadonlyArray<CoreTabItem>;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  variant?: TabsVariant;
  flush?: boolean;
  orientation?: TabsOrientation;
  activationMode?: TabsActivationMode;
  ariaLabel?: string;
  className?: string;
  children?: ReactNode;
}

/** Styled Tabs component with keyboard roving focus, underline/pill variants, and flush panel support. */
export function Tabs({
  items,
  value,
  defaultValue,
  onValueChange,
  variant = 'underline',
  flush = false,
  orientation = 'horizontal',
  activationMode = 'automatic',
  ariaLabel,
  className,
  children,
}: TabsProps) {
  const rootClass = [styles.root, className].filter(Boolean).join(' ');
  const listClass = [styles.list, styles[variant]].filter(Boolean).join(' ');

  return (
    <HeadlessTabs.Root
      value={value}
      defaultValue={defaultValue ?? items[0]?.value}
      onValueChange={onValueChange}
      orientation={orientation}
      activationMode={activationMode}
      className={rootClass}
      data-variant={variant}
    >
      <HeadlessTabs.List
        aria-label={ariaLabel}
        className={listClass}
        data-variant={variant}
        data-flush={flush ? '' : undefined}
      >
        {items.map((item) => (
          <HeadlessTabs.Trigger
            key={item.value}
            value={item.value}
            disabled={item.disabled}
            {...(item.content === undefined ? { 'aria-controls': undefined } : {})}
            className={styles.trigger}
          >
            {item.label}
          </HeadlessTabs.Trigger>
        ))}
      </HeadlessTabs.List>

      {items.map((item) =>
        item.content !== undefined ? (
          <HeadlessTabs.Content key={item.value} value={item.value} className={styles.panel}>
            {item.content}
          </HeadlessTabs.Content>
        ) : null,
      )}

      {children}
    </HeadlessTabs.Root>
  );
}
