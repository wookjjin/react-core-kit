import type { HTMLAttributes, ReactNode } from 'react';
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  InfoIcon,
} from '@core/ui/_icons/Icons';
import styles from './Alert.module.css';

export type AlertVariant = 'info' | 'success' | 'warning' | 'danger';

export interface AlertProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  variant?: AlertVariant;
  title?: ReactNode;
  flush?: boolean;
  children?: ReactNode;
}

const ALERT_ICONS: Record<AlertVariant, typeof InfoIcon> = {
  info: InfoIcon,
  success: CheckCircleIcon,
  warning: AlertTriangleIcon,
  danger: AlertCircleIcon,
};

/** Semantic Alert banner with status icon and RSC compatibility (no client hooks). */
export function Alert({
  variant = 'info',
  title,
  flush = false,
  role,
  className,
  children,
  ...props
}: AlertProps) {
  const Icon = ALERT_ICONS[variant];
  const resolvedRole = role ?? (variant === 'danger' || variant === 'warning' ? 'alert' : 'status');
  const classes = [styles.alert, styles[variant], className].filter(Boolean).join(' ');

  return (
    <div
      role={resolvedRole}
      data-variant={variant}
      data-flush={flush ? '' : undefined}
      className={classes}
      {...props}
    >
      <span className={styles.icon} aria-hidden="true">
        <Icon />
      </span>
      <div className={styles.content}>
        {title !== undefined && <p className={styles.title}>{title}</p>}
        {children !== undefined && <div className={styles.body}>{children}</div>}
      </div>
    </div>
  );
}
