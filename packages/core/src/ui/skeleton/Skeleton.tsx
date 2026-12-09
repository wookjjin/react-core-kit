import type { CSSProperties, HTMLAttributes } from 'react';
import styles from './Skeleton.module.css';

export type SkeletonVariant = 'text' | 'rect' | 'circle';

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  variant?: SkeletonVariant;
  width?: string | number;
  height?: string | number;
  lines?: number;
  ariaLabel?: string;
}

function toCssSize(value: string | number | undefined): string | undefined {
  if (value === undefined) return undefined;
  return typeof value === 'number' ? `${value}px` : value;
}

/** RSC-safe Skeleton placeholder supporting text stacks, rectangular blocks, and circles. */
export function Skeleton({
  variant = 'text',
  width,
  height,
  lines = 1,
  ariaLabel,
  className,
  style,
  ...props
}: SkeletonProps) {
  const customVars: Record<string, string> = {};
  const cssWidth = toCssSize(width);
  const cssHeight = toCssSize(height);
  if (cssWidth !== undefined) customVars['--skeleton-width'] = cssWidth;
  if (cssHeight !== undefined) customVars['--skeleton-height'] = cssHeight;

  const mergedStyle = { ...customVars, ...style } as CSSProperties;

  if (variant === 'text' && lines > 1) {
    const stackClass = [styles.stack, className].filter(Boolean).join(' ');
    return (
      <div
        role={ariaLabel ? 'status' : undefined}
        aria-label={ariaLabel}
        aria-hidden={ariaLabel ? undefined : true}
        className={stackClass}
        {...props}
      >
        {Array.from({ length: lines }, (_, index) => {
          const isLast = index === lines - 1;
          const lineClass = [styles.skeleton, styles.text, isLast ? styles.lastLine : '']
            .filter(Boolean)
            .join(' ');
          return <span key={index} className={lineClass} style={mergedStyle} />;
        })}
      </div>
    );
  }

  const singleClass = [styles.skeleton, styles[variant], className].filter(Boolean).join(' ');
  return (
    <div
      role={ariaLabel ? 'status' : undefined}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
      data-variant={variant}
      className={singleClass}
      style={mergedStyle}
      {...props}
    />
  );
}
