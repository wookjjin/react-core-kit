'use client';

import { Fragment } from 'react';
import type { ReactElement, ReactNode } from 'react';
import {
  DropdownMenu as HeadlessDropdownMenu,
  type DropdownMenuAlign,
  type DropdownMenuSide,
} from '@repo/headless/ui/dropdown-menu';
import { MoreHorizontalIcon } from '@core/ui/_icons/Icons';
import styles from './DropdownMenu.module.css';

export interface CoreDropdownMenuItem {
  id: string;
  label: ReactNode;
  onSelect: () => void;
  disabled?: boolean;
  danger?: boolean;
  separatorBefore?: boolean;
}

export interface DropdownMenuProps {
  trigger?: ReactElement;
  items: ReadonlyArray<CoreDropdownMenuItem>;
  align?: DropdownMenuAlign;
  side?: DropdownMenuSide;
  ariaLabel?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/** Styled action DropdownMenu built on @repo/headless/ui/dropdown-menu with clamped Portal menu. */
export function DropdownMenu({
  trigger,
  items,
  align = 'end',
  side = 'bottom',
  ariaLabel = '더 보기',
  open,
  defaultOpen,
  onOpenChange,
}: DropdownMenuProps) {
  return (
    <HeadlessDropdownMenu.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
    >
      {trigger ? (
        <HeadlessDropdownMenu.Trigger asChild>{trigger}</HeadlessDropdownMenu.Trigger>
      ) : (
        <HeadlessDropdownMenu.Trigger className={styles.triggerBtn} aria-label={ariaLabel}>
          <MoreHorizontalIcon />
        </HeadlessDropdownMenu.Trigger>
      )}
      <HeadlessDropdownMenu.Portal>
        <HeadlessDropdownMenu.Content side={side} align={align} className={styles.content}>
          {items.map((item) => (
            <Fragment key={item.id}>
              {item.separatorBefore && <HeadlessDropdownMenu.Separator className={styles.separator} />}
              <HeadlessDropdownMenu.Item
                disabled={item.disabled}
                danger={item.danger}
                onSelect={() => item.onSelect()}
                className={styles.item}
              >
                {item.label}
              </HeadlessDropdownMenu.Item>
            </Fragment>
          ))}
        </HeadlessDropdownMenu.Content>
      </HeadlessDropdownMenu.Portal>
    </HeadlessDropdownMenu.Root>
  );
}
