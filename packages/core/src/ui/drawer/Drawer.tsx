'use client';

import type { ReactNode } from 'react';
import { Drawer as HeadlessDrawer } from '@repo/headless/ui/drawer';
import type { DrawerSide } from '@repo/headless/ui/drawer';
import { CloseIcon } from '@core/ui/_icons/Icons';
import styles from './Drawer.module.css';

export type { DrawerSide } from '@repo/headless/ui/drawer';
export type DrawerSize = 'sm' | 'md' | 'lg';

export interface DrawerProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: DrawerSide;
  size?: DrawerSize;
  closeOnOutsideClick?: boolean;
  closeOnEscape?: boolean;
  closeLabel?: string;
  trigger?: ReactNode;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
}

/** Edge-anchored slide-over detail sheet built on @repo/headless/ui/drawer. */
export function Drawer({
  open,
  defaultOpen,
  onOpenChange,
  side = 'right',
  size = 'md',
  closeOnOutsideClick = true,
  closeOnEscape = true,
  closeLabel = 'Close',
  trigger,
  title,
  description,
  children,
  footer,
}: DrawerProps) {
  const isHorizontal = side === 'left' || side === 'right';
  const contentClass = [styles.content, isHorizontal ? styles[size] : styles[`${size}Vertical`]]
    .filter(Boolean)
    .join(' ');

  return (
    <HeadlessDrawer.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      side={side}
      closeOnOutsideClick={closeOnOutsideClick}
      closeOnEscape={closeOnEscape}
    >
      {trigger ? <HeadlessDrawer.Trigger asChild>{trigger}</HeadlessDrawer.Trigger> : null}
      <HeadlessDrawer.Portal>
        <HeadlessDrawer.Overlay className={styles.overlay} />
        <HeadlessDrawer.Content className={contentClass}>
          <div className={styles.header}>
            <div className={styles.headerText}>
              <HeadlessDrawer.Title className={styles.title}>{title}</HeadlessDrawer.Title>
              {description ? (
                <HeadlessDrawer.Description className={styles.description}>
                  {description}
                </HeadlessDrawer.Description>
              ) : null}
            </div>
            <HeadlessDrawer.Close className={styles.closeBtn} aria-label={closeLabel}>
              <CloseIcon />
            </HeadlessDrawer.Close>
          </div>
          <div className={styles.body}>{children}</div>
          {footer ? <div className={styles.footer}>{footer}</div> : null}
        </HeadlessDrawer.Content>
      </HeadlessDrawer.Portal>
    </HeadlessDrawer.Root>
  );
}
