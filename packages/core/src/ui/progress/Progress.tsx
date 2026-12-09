import type { CSSProperties, HTMLAttributes } from 'react';
import styles from './Progress.module.css';

export type ProgressVariant = 'primary' | 'success' | 'warning' | 'danger';
export type ProgressSize = 'sm' | 'md';

export interface ProgressProps extends HTMLAttributes<HTMLDivElement> {
  value?: number;
  max?: number;
  indeterminate?: boolean;
  variant?: ProgressVariant;
  size?: ProgressSize;
  label?: string;
  valueText?: string;
  ariaLabel?: string;
}

/** RSC-safe linear progress bar with `role="progressbar"` and `tabular-nums` value display. */
export function Progress({
  value = 0,
  max = 100,
  indeterminate = false,
  variant = 'primary',
  size = 'md',
  label,
  valueText,
  ariaLabel,
  className,
  style,
  ...props
}: ProgressProps) {
  const safeMax = max > 0 ? max : 100;
  const clamped = Math.min(Math.max(value, 0), safeMax);
  const percent = (clamped / safeMax) * 100;
  const fillStyle = {
    '--progress-width': `${percent}%`,
    ...style,
  } as CSSProperties;

  return (
    <div className={[styles.root, className].filter(Boolean).join(' ')} {...props}>
      {label || valueText ? (
        <div className={styles.header}>
          {label ? <span className={styles.label}>{label}</span> : <span />}
          {valueText ? <span className={styles.valueText}>{valueText}</span> : null}
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-label={ariaLabel ?? label}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={indeterminate ? undefined : clamped}
        aria-valuetext={valueText}
        className={[styles.track, styles[size]].filter(Boolean).join(' ')}
      >
        <div
          className={[
            styles.fill,
            styles[variant],
            indeterminate ? styles.indeterminate : '',
          ]
            .filter(Boolean)
            .join(' ')}
          style={indeterminate ? style : fillStyle}
        />
      </div>
    </div>
  );
}
