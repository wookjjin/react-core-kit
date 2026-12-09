import type { ElementType, ReactNode } from 'react';
import styles from './Breadcrumb.module.css';

export interface BreadcrumbItem {
  label: string;
  href?: string;
  current?: boolean;
}

export interface BreadcrumbProps {
  items: ReadonlyArray<BreadcrumbItem>;
  ariaLabel?: string;
  separator?: ReactNode;
  linkComponent?: ElementType<{ href: string; className?: string; children?: ReactNode }>;
  className?: string;
}

/** RSC-compatible hierarchical navigation trail with `aria-current="page"` on the current crumb. */
export function Breadcrumb({
  items,
  ariaLabel = 'Breadcrumb',
  separator = '/',
  linkComponent: LinkComponent = 'a',
  className,
}: BreadcrumbProps) {
  return (
    <nav
      aria-label={ariaLabel}
      className={[styles.nav, className].filter(Boolean).join(' ')}
    >
      <ol className={styles.list}>
        {items.map((item, index) => {
          const isCurrent = item.current ?? index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className={styles.item}>
              {index > 0 ? (
                <span className={styles.separator} aria-hidden="true">
                  {separator}
                </span>
              ) : null}
              {isCurrent || !item.href ? (
                <span
                  className={isCurrent ? styles.current : styles.text}
                  aria-current={isCurrent ? 'page' : undefined}
                >
                  {item.label}
                </span>
              ) : (
                <LinkComponent href={item.href} className={styles.link}>
                  {item.label}
                </LinkComponent>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
