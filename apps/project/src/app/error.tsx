'use client';

import Link from 'next/link';
import { Button, EmptyState } from '@repo/core/ui';
import { ProjectPanel } from '@/shared/ui';
import styles from './status.module.css';

export interface AppErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function AppError({ error, reset }: AppErrorProps) {
  return (
    <ProjectPanel
      title="화면을 불러오지 못했습니다"
      description="일시적인 오류가 발생했습니다. 다시 시도하거나 팀 멤버 화면으로 이동해 주세요."
    >
      <EmptyState
        role="alert"
        title="일시적인 오류가 발생했습니다"
        description={
          <>
            <span>요청을 처리하는 중 문제가 발생했습니다.</span>
            {error.digest && <span className={styles.digest}>오류 코드: {error.digest}</span>}
          </>
        }
        action={
          <div className={styles.actions}>
            <Button type="button" variant="primary" onClick={reset}>
              다시 시도
            </Button>
            <Button asChild variant="secondary">
              <Link href="/users">팀 멤버로 이동</Link>
            </Button>
          </div>
        }
      />
    </ProjectPanel>
  );
}
