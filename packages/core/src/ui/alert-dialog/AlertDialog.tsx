'use client';

import { useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { AlertDialog as HeadlessAlertDialog } from '@repo/headless/ui/alert-dialog';
import { Button } from '@core/ui/button';
import styles from './AlertDialog.module.css';

export type AlertDialogVariant = 'danger' | 'primary';
export type AlertDialogSize = 'sm' | 'md';

export interface AlertDialogProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: ReactNode;
  title: string;
  description?: ReactNode;
  cancelLabel?: string;
  confirmLabel?: string;
  variant?: AlertDialogVariant;
  size?: AlertDialogSize;
  loading?: boolean;
  onConfirm?: () => void | Promise<void>;
  onCancel?: () => void;
  children?: ReactNode;
}

/**
 * Confirmation dialog built on @repo/headless/ui/alert-dialog for destructive or irreversible
 * actions. Blocks outside clicks by default and places initial focus on the Cancel button.
 */
export function AlertDialog({
  open,
  defaultOpen,
  onOpenChange,
  trigger,
  title,
  description,
  cancelLabel = 'Cancel',
  confirmLabel = 'Confirm',
  variant = 'danger',
  size = 'sm',
  loading = false,
  onConfirm,
  onCancel,
  children,
}: AlertDialogProps) {
  const [submitting, setSubmitting] = useState(false);
  const isBusy = loading || submitting;

  const handleConfirm = async (event: MouseEvent<HTMLButtonElement>) => {
    if (!onConfirm) return;
    const result = onConfirm();
    if (result && typeof (result as Promise<void>).then === 'function') {
      event.preventDefault();
      setSubmitting(true);
      try {
        await result;
      } finally {
        setSubmitting(false);
      }
    }
  };

  return (
    <HeadlessAlertDialog.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      closeOnOutsideClick={false}
    >
      {trigger ? <HeadlessAlertDialog.Trigger asChild>{trigger}</HeadlessAlertDialog.Trigger> : null}
      <HeadlessAlertDialog.Portal>
        <HeadlessAlertDialog.Overlay className={styles.overlay} />
        <HeadlessAlertDialog.Content
          className={[styles.content, styles[size]].filter(Boolean).join(' ')}
        >
          <div className={styles.header}>
            <HeadlessAlertDialog.Title className={styles.title}>
              {title}
            </HeadlessAlertDialog.Title>
            {description ? (
              <HeadlessAlertDialog.Description className={styles.description}>
                {description}
              </HeadlessAlertDialog.Description>
            ) : null}
          </div>
          {children ? <div className={styles.body}>{children}</div> : null}
          <div className={styles.footer}>
            <HeadlessAlertDialog.Cancel asChild>
              <Button variant="secondary" disabled={isBusy} onClick={onCancel}>
                {cancelLabel}
              </Button>
            </HeadlessAlertDialog.Cancel>
            <HeadlessAlertDialog.Action asChild>
              <Button
                variant={variant}
                loading={isBusy}
                onClick={(event) => {
                  void handleConfirm(event);
                }}
              >
                {confirmLabel}
              </Button>
            </HeadlessAlertDialog.Action>
          </div>
        </HeadlessAlertDialog.Content>
      </HeadlessAlertDialog.Portal>
    </HeadlessAlertDialog.Root>
  );
}
