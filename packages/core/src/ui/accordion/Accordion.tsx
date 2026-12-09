'use client';

import type { ReactNode } from 'react';
import {
  Accordion as HeadlessAccordion,
  type AccordionType,
} from '@repo/headless/ui/accordion';
import { ChevronDownIcon } from '@core/ui/_icons/Icons';
import styles from './Accordion.module.css';

export type { AccordionType } from '@repo/headless/ui/accordion';
export type AccordionVariant = 'bordered' | 'flush';

export interface CoreAccordionItem {
  value: string;
  title: ReactNode;
  description?: ReactNode;
  content: ReactNode;
  disabled?: boolean;
}

export interface AccordionProps {
  items: ReadonlyArray<CoreAccordionItem>;
  type?: AccordionType;
  collapsible?: boolean;
  value?: string | ReadonlyArray<string>;
  defaultValue?: string | ReadonlyArray<string>;
  onValueChange?: (value: string | string[]) => void;
  disabled?: boolean;
  variant?: AccordionVariant;
  className?: string;
}

/**
 * Collapsible Accordion built on @repo/headless/ui/accordion with single/multiple modes
 * and Up/Down/Home/End keyboard navigation.
 */
export function Accordion({
  items,
  type = 'single',
  collapsible = true,
  value,
  defaultValue,
  onValueChange,
  disabled = false,
  variant = 'bordered',
  className,
}: AccordionProps) {
  return (
    <HeadlessAccordion.Root
      type={type}
      collapsible={collapsible}
      value={value}
      defaultValue={defaultValue}
      onValueChange={onValueChange}
      disabled={disabled}
      className={[styles.root, styles[variant], className].filter(Boolean).join(' ')}
    >
      {items.map((item) => (
        <HeadlessAccordion.Item
          key={item.value}
          value={item.value}
          disabled={item.disabled}
          className={styles.item}
        >
          <HeadlessAccordion.Header className={styles.header}>
            <HeadlessAccordion.Trigger className={styles.trigger}>
              <span className={styles.titleWrap}>
                <span className={styles.title}>{item.title}</span>
                {item.description ? (
                  <span className={styles.description}>{item.description}</span>
                ) : null}
              </span>
              <ChevronDownIcon className={styles.chevron} />
            </HeadlessAccordion.Trigger>
          </HeadlessAccordion.Header>
          <HeadlessAccordion.Content className={styles.content}>
            <div className={styles.body}>{item.content}</div>
          </HeadlessAccordion.Content>
        </HeadlessAccordion.Item>
      ))}
    </HeadlessAccordion.Root>
  );
}
