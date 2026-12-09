import type { HTMLAttributes } from 'react';
import styles from './Spinner.module.css';

export type SpinnerSize = 'sm' | 'md' | 'lg';
export type SpinnerTone = 'current' | 'primary' | 'muted';

export interface SpinnerProps extends HTMLAttributes<HTMLSpanElement> {
  size?: SpinnerSize;
  tone?: SpinnerTone;
  label?: string;
  showLabel?: boolean;
}

/** RSC-safe inline status spinner obeying `prefers-reduced-motion`. */
export function Spinner({
  size = 'md',
  tone = 'primary',
  label = 'Loading',
  showLabel = false,
  className,
  ...props
}: SpinnerProps) {
  return (
    <span
      role="status"
      aria-label={showLabel ? undefined : label}
      className={[styles.root, styles[tone], className].filter(Boolean).join(' ')}
      {...props}
    >
      <span className={[styles.circle, styles[size]].filter(Boolean).join(' ')} aria-hidden="true" />
      {showLabel ? <span className={styles.label}>{label}</span> : null}
    </span>
  );
}
