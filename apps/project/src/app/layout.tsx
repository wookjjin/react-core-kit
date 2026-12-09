import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@repo/core/tokens.css';
import '@repo/core/styles.css';
import '@/shared/styles/theme.css';
import { AppNav, AppToaster } from '@/shared/ui';
import styles from './layout.module.css';

export const metadata: Metadata = {
  title: 'Core Console',
  description: '워크스페이스 팀 멤버 및 구독 관리 콘솔',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <AppToaster>
          <a href="#main-content" className={styles.skipLink}>
            본문으로 건너뛰기
          </a>
          <header className={styles.header}>
            <AppNav />
          </header>
          <main id="main-content" tabIndex={-1} className={styles.main}>
            {children}
          </main>
        </AppToaster>
      </body>
    </html>
  );
}
