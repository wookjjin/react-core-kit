'use client';

import { isValidElement } from 'react';
import type { ReactNode } from 'react';
import { Dialog as HeadlessDialog } from '@repo/headless/ui/dialog';
import { CloseIcon } from '@core/ui/_icons/Icons';
import styles from './Dialog.module.css';

export type DialogSize = 'sm' | 'md' | 'lg';

export interface DialogProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: ReactNode;
  title: string;
  description?: string;
  footer?: ReactNode;
  size?: DialogSize;
  closeOnOutsideClick?: boolean;
  closeOnEscape?: boolean;
  closeLabel?: string;
  className?: string;
  children: ReactNode;
}

/** Default styled modal Dialog built on @repo/headless/ui/dialog with FocusTrap and Portal. */
export function Dialog({
  open,
  defaultOpen,
  onOpenChange,
  trigger,
  title,
  description,
  footer,
  size = 'md',
  closeOnOutsideClick = true,
  closeOnEscape = true,
  closeLabel = '닫기',
  className,
  children,
}: DialogProps) {
  const contentClass = [styles.content, styles[size], className].filter(Boolean).join(' ');

  return (
    <HeadlessDialog.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      closeOnOutsideClick={closeOnOutsideClick}
      closeOnEscape={closeOnEscape}
    >
      {trigger !== undefined &&
        (isValidElement(trigger) ? (
          <HeadlessDialog.Trigger asChild>{trigger}</HeadlessDialog.Trigger>
        ) : (
          <HeadlessDialog.Trigger>{trigger}</HeadlessDialog.Trigger>
        ))}

      <HeadlessDialog.Portal>
        <HeadlessDialog.Overlay className={styles.overlay} />
        <HeadlessDialog.Content className={contentClass}>
          <div className={styles.header}>
            <div className={styles.headingGroup}>
              <HeadlessDialog.Title className={styles.title}>{title}</HeadlessDialog.Title>
              {description && (
                <HeadlessDialog.Description className={styles.description}>
                  {description}
                </HeadlessDialog.Description>
              )}
            </div>
            <HeadlessDialog.Close className={styles.closeBtn} aria-label={closeLabel}>
              <CloseIcon />
            </HeadlessDialog.Close>
          </div>
          <div className={styles.body}>{children}</div>
          {footer && <div className={styles.footer}>{footer}</div>}
        </HeadlessDialog.Content>
      </HeadlessDialog.Portal>
    </HeadlessDialog.Root>
  );
}
