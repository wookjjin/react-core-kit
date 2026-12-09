import type { ReactNode } from 'react';
import styles from './ProjectPanel.module.css';

export interface ProjectPanelProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  bleed?: boolean;
  children: ReactNode;
}

/** Project-owned surface container styled with semantic tokens; supports bleed mode for tables. */
export function ProjectPanel({
  title,
  description,
  actions,
  bleed = false,
  children,
}: ProjectPanelProps) {
  const headerClass = [styles.header, bleed ? styles.headerBleed : ''].filter(Boolean).join(' ');
  const bodyClass = [styles.body, bleed ? styles.bodyBleed : ''].filter(Boolean).join(' ');

  return (
    <section className={styles.panel}>
      <header className={headerClass}>
        <div>
          <h1 className={styles.title}>{title}</h1>
          {description && <p className={styles.description}>{description}</p>}
        </div>
        {actions && <div>{actions}</div>}
      </header>
      <div className={bodyClass}>{children}</div>
    </section>
  );
}
