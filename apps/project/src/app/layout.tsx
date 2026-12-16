import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import type { ReactNode } from 'react';
import '@repo/core/tokens.css';
import '@repo/core/styles.css';
import '@/shared/styles/theme.css';
import { resolveSessionFromCookieValue, SESSION_COOKIE_NAME } from '@/app/api/_lib/auth';
import {
  parseThemeConfigFromCookies,
  THEME_COOKIE_KEY,
  THEME_PREFS_COOKIE_KEY,
  THEME_RESOLVED_COOKIE_KEY,
} from '@/shared/lib';
import { AppNav, AppToaster, ConsoleSessionProvider } from '@/shared/ui';
import styles from './layout.module.css';

export const metadata: Metadata = {
  title: 'Core Console',
  description: '워크스페이스 팀 멤버 및 구독 관리 콘솔',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  const { config, resolvedTheme } = parseThemeConfigFromCookies(
    cookieStore.get(THEME_COOKIE_KEY)?.value,
    cookieStore.get(THEME_PREFS_COOKIE_KEY)?.value,
    cookieStore.get(THEME_RESOLVED_COOKIE_KEY)?.value,
  );
  const initialSession = resolveSessionFromCookieValue(
    cookieStore.get(SESSION_COOKIE_NAME)?.value,
  );

  return (
    <html
      lang="ko"
      data-theme={resolvedTheme}
      data-theme-mode={config.mode}
      data-primary={config.primary}
      data-neutral={config.neutral}
      data-radius={config.radius}
      data-font={config.font}
    >
      <body>
        <AppToaster>
          <ConsoleSessionProvider initialSession={initialSession}>
            <a href="#main-content" className={styles.skipLink}>
              본문으로 건너뛰기
            </a>
            <header className={styles.header}>
              <AppNav initialTheme={resolvedTheme} initialThemeConfig={config} />
            </header>
            <main id="main-content" tabIndex={-1} className={styles.main}>
              {children}
            </main>
          </ConsoleSessionProvider>
        </AppToaster>
      </body>
    </html>
  );
}
