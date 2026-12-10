import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import type { ReactNode } from 'react';
import '@repo/core/tokens.css';
import '@repo/core/styles.css';
import '@/shared/styles/theme.css';
import { AppNav, AppToaster, type ConsoleTheme } from '@/shared/ui';
import styles from './layout.module.css';

export const metadata: Metadata = {
  title: 'Core Console',
  description: '워크스페이스 팀 멤버 및 구독 관리 콘솔',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  const initialTheme: ConsoleTheme =
    cookieStore.get('core-console-theme')?.value === 'dark' ? 'dark' : 'light';

  return (
    <html lang="ko" data-theme={initialTheme}>
      <body>
        <AppToaster>
          <a href="#main-content" className={styles.skipLink}>
            본문으로 건너뛰기
          </a>
          <header className={styles.header}>
            <AppNav initialTheme={initialTheme} />
          </header>
          <main id="main-content" tabIndex={-1} className={styles.main}>
            {children}
          </main>
        </AppToaster>
      </body>
    </html>
  );
}
