import type { HTMLAttributes, ReactNode } from 'react';
import { InboxIcon } from '@core/ui/_icons/Icons';
import styles from './EmptyState.module.css';

export interface EmptyStateProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  compact?: boolean;
}

/** RSC-safe EmptyState block for empty tables, filtered results, and blank panels. */
export function EmptyState({
  icon,
  title,
  description,
  action,
  compact = false,
  className,
  ...props
}: EmptyStateProps) {
  const rootClass = [styles.root, className].filter(Boolean).join(' ');

  return (
    <div className={rootClass} data-compact={compact ? '' : undefined} {...props}>
      <div className={styles.iconWrap} aria-hidden="true">
        {icon ?? <InboxIcon />}
      </div>
      <div className={styles.textGroup}>
        <p className={styles.title}>{title}</p>
        {description !== undefined && <p className={styles.description}>{description}</p>}
      </div>
      {action !== undefined && <div className={styles.action}>{action}</div>}
    </div>
  );
}
