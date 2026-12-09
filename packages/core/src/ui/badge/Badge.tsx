import type { HTMLAttributes, ReactNode, Ref } from 'react';
import styles from './Badge.module.css';

export type BadgeVariant = 'neutral' | 'success' | 'warning' | 'danger';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  children: ReactNode;
  ref?: Ref<HTMLSpanElement>;
}

/** Semantic status badge styled via @repo/core CSS Variables and CSS Modules. */
export function Badge({
  variant = 'neutral',
  className,
  children,
  ref,
  ...props
}: BadgeProps) {
  const classes = [styles.badge, styles[variant], className].filter(Boolean).join(' ');
  return (
    <span ref={ref} className={classes} data-variant={variant} {...props}>
      {children}
    </span>
  );
}
