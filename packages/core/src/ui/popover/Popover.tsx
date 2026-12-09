'use client';

import { isValidElement } from 'react';
import type { ReactNode } from 'react';
import {
  Popover as HeadlessPopover,
  type PopoverAlign,
  type PopoverSide,
} from '@repo/headless/ui/popover';
import styles from './Popover.module.css';

export interface PopoverProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger: ReactNode;
  title?: string;
  side?: PopoverSide;
  align?: PopoverAlign;
  sideOffset?: number;
  className?: string;
  children: ReactNode;
}

/** Default styled floating Popover built on @repo/headless/ui/popover with clamped positioning. */
export function Popover({
  open,
  defaultOpen,
  onOpenChange,
  trigger,
  title,
  side = 'bottom',
  align = 'start',
  sideOffset = 6,
  className,
  children,
}: PopoverProps) {
  const contentClass = [styles.content, className].filter(Boolean).join(' ');

  return (
    <HeadlessPopover.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      {isValidElement(trigger) ? (
        <HeadlessPopover.Trigger asChild>{trigger}</HeadlessPopover.Trigger>
      ) : (
        <HeadlessPopover.Trigger>{trigger}</HeadlessPopover.Trigger>
      )}

      <HeadlessPopover.Portal>
        <HeadlessPopover.Content
          side={side}
          align={align}
          sideOffset={sideOffset}
          className={contentClass}
        >
          {title && (
            <div className={styles.header}>
              <p className={styles.title}>{title}</p>
            </div>
          )}
          <div className={styles.body}>{children}</div>
        </HeadlessPopover.Content>
      </HeadlessPopover.Portal>
    </HeadlessPopover.Root>
  );
}
