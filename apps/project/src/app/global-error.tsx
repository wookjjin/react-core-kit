'use client';

import '@repo/core/tokens.css';
import '@repo/core/styles.css';
import '@/shared/styles/theme.css';
import { Button } from '@repo/core/ui';
import styles from './status.module.css';

export interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  return (
    <html lang="ko">
      <body className={styles.globalBody}>
        <section className={styles.globalCard} role="alert">
          <h1 className={styles.globalTitle}>애플리케이션 오류가 발생했습니다</h1>
          <p className={styles.globalDesc}>
            예기치 않은 오류가 발생했습니다. 아래 버튼을 눌러 화면을 다시 불러와 주세요.
          </p>
          {error.digest && <p className={styles.digest}>오류 코드: {error.digest}</p>}
          <div className={styles.actions}>
            <Button type="button" variant="primary" onClick={reset}>
              다시 시도
            </Button>
          </div>
        </section>
      </body>
    </html>
  );
}
