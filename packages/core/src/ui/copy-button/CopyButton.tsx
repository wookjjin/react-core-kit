'use client';

import { useEffect, useRef, useState } from 'react';
import type { ButtonHTMLAttributes } from 'react';
import { CheckIcon, CopyIcon } from '@core/ui/_icons/Icons';
import { Tooltip } from '@core/ui/tooltip';
import styles from './CopyButton.module.css';

export type CopyButtonVariant = 'ghost' | 'secondary';
export type CopyButtonSize = 'sm' | 'md';

export interface CopyButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'value'> {
  value: string;
  label?: string;
  copiedLabel?: string;
  showLabel?: boolean;
  variant?: CopyButtonVariant;
  size?: CopyButtonSize;
  resetDelayMs?: number;
  onCopied?: (value: string) => void;
}

/**
 * Clipboard copy button with transient CheckIcon and Tooltip confirmation feedback.
 */
export function CopyButton({
  value,
  label = '복사',
  copiedLabel = '복사됨',
  showLabel = false,
  variant = 'ghost',
  size = 'sm',
  resetDelayMs = 1800,
  onCopied,
  disabled = false,
  onClick,
  className,
  ...props
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async (event: React.MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented || disabled) return;

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      }
    } catch {
      // Clipboard write may fail in restricted browser contexts; still reflect action callback.
    }

    setCopied(true);
    onCopied?.(value);

    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      setCopied(false);
    }, resetDelayMs);
  };

  const currentLabel = copied ? copiedLabel : label;
  const classes = [
    styles.button,
    styles[variant],
    styles[size],
    showLabel ? styles.withLabel : styles.iconOnly,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Tooltip content={currentLabel}>
      <button
        type="button"
        disabled={disabled}
        aria-label={showLabel ? undefined : currentLabel}
        data-copied={copied ? '' : undefined}
        className={classes}
        onClick={(event) => {
          void handleCopy(event);
        }}
        {...props}
      >
        {copied ? <CheckIcon className={styles.copiedIcon} /> : <CopyIcon />}
        {showLabel ? <span>{currentLabel}</span> : null}
      </button>
    </Tooltip>
  );
}
