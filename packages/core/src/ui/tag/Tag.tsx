'use client';

import type { HTMLAttributes, ReactNode } from 'react';
import { CloseIcon } from '@core/ui/_icons/Icons';
import styles from './Tag.module.css';

export type TagVariant = 'neutral' | 'primary' | 'success' | 'warning' | 'danger';
export type TagSize = 'sm' | 'md';

export interface TagProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  label?: string;
  children: ReactNode;
  variant?: TagVariant;
  size?: TagSize;
  onRemove?: () => void;
  removeLabel?: string;
  disabled?: boolean;
}

/** Removable active filter chip distinct from read-only status Badges. */
export function Tag({
  label,
  children,
  variant = 'neutral',
  size = 'md',
  onRemove,
  removeLabel,
  disabled = false,
  className,
  ...props
}: TagProps) {
  const classes = [styles.tag, styles[variant], styles[size], className].filter(Boolean).join(' ');
  const resolvedRemoveLabel =
    removeLabel ?? (label ? `${label} 필터 제거` : '필터 제거');

  return (
    <span className={classes} data-disabled={disabled ? '' : undefined} {...props}>
      {label ? <span className={styles.prefix}>{label}:</span> : null}
      <span className={styles.value}>{children}</span>
      {onRemove ? (
        <button
          type="button"
          className={styles.removeBtn}
          aria-label={resolvedRemoveLabel}
          disabled={disabled}
          onClick={onRemove}
        >
          <CloseIcon />
        </button>
      ) : null}
    </span>
  );
}
