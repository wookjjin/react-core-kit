import { Skeleton } from '@repo/core/ui';
import styles from './status.module.css';

export default function AppLoading() {
  return (
    <section
      className={styles.loadingPanel}
      role="status"
      aria-label="화면을 불러오는 중입니다"
    >
      <div className={styles.loadingHeader}>
        <Skeleton variant="text" width={180} height={20} />
        <Skeleton variant="text" width={320} height={14} />
      </div>
      <div className={styles.loadingBody}>
        <Skeleton variant="rect" width="100%" height={40} />
        <Skeleton variant="rect" width="100%" height={40} />
        <Skeleton variant="rect" width="100%" height={40} />
        <Skeleton variant="rect" width="100%" height={40} />
      </div>
    </section>
  );
}
