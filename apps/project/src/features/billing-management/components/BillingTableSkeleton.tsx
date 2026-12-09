'use client';

import { Skeleton } from '@repo/core/ui';
import styles from './BillingTableSkeleton.module.css';

const SKELETON_ROWS = [1, 2, 3, 4] as const;

/** Loading placeholder matching BillingManagementPage table rows without layout shift. */
export function BillingTableSkeleton() {
  return (
    <div className={styles.wrapper} role="status" aria-label="청구 계정 목록을 불러오는 중입니다">
      <div className={styles.headerRow}>
        <Skeleton width="22%" height={12} />
        <Skeleton width="16%" height={12} />
        <Skeleton width="18%" height={12} />
        <Skeleton width="16%" height={12} />
        <Skeleton width="18%" height={12} />
      </div>
      {SKELETON_ROWS.map((row) => (
        <div key={row} className={styles.row}>
          <Skeleton width="24%" height={14} />
          <Skeleton width="14%" height={14} />
          <Skeleton width="16%" height={14} />
          <Skeleton variant="rect" width={68} height={22} />
          <Skeleton width="16%" height={14} />
        </div>
      ))}
    </div>
  );
}
