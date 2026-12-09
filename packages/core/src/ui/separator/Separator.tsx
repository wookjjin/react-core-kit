import type { HTMLAttributes } from 'react';
import styles from './Separator.module.css';

export type SeparatorOrientation = 'horizontal' | 'vertical';

export interface SeparatorProps extends HTMLAttributes<HTMLDivElement> {
  orientation?: SeparatorOrientation;
  decorative?: boolean;
  label?: string;
}

/** RSC-safe horizontal or vertical divider with WAI-ARIA `role="separator"` semantics. */
export function Separator({
  orientation = 'horizontal',
  decorative = false,
  label,
  className,
  ...props
}: SeparatorProps) {
  const role = decorative ? 'none' : 'separator';
  const ariaOrientation = decorative ? undefined : orientation;
  const ariaHidden = decorative ? true : undefined;

  if (orientation === 'horizontal' && label) {
    return (
      <div
        role={role}
        aria-orientation={ariaOrientation}
        aria-hidden={ariaHidden}
        className={[styles.labeled, className].filter(Boolean).join(' ')}
        {...props}
      >
        <span className={styles.line} aria-hidden="true" />
        <span className={styles.label}>{label}</span>
        <span className={styles.line} aria-hidden="true" />
      </div>
    );
  }

  return (
    <div
      role={role}
      aria-orientation={ariaOrientation}
      aria-hidden={ariaHidden}
      className={[styles.separator, styles[orientation], className].filter(Boolean).join(' ')}
      {...props}
    />
  );
}
