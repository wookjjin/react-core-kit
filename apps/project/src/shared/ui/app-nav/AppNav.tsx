'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { CommandPalette, type CoreCommandItem } from '@repo/core/ui';
import styles from './AppNav.module.css';

const NAV_ITEMS = [
  { href: '/users', label: '팀 멤버' },
  { href: '/billing', label: '구독 및 청구' },
  { href: '/settings', label: '설정' },
  { href: '/demo', label: '제품 데모' },
] as const;

type ConsoleTheme = 'light' | 'dark';

const THEME_STORAGE_KEY = 'core-console-theme';

function ThemeIcon({ theme }: { theme: ConsoleTheme }) {
  if (theme === 'dark') {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={styles.themeIcon}
      >
        <circle cx="8" cy="8" r="3.2" />
        <path d="M8 1.5v1.3M8 13.2v1.3M1.5 8h1.3M13.2 8h1.3M3.4 3.4l.9.9M11.7 11.7l.9.9M12.6 3.4l-.9.9M4.3 11.7l-.9.9" />
      </svg>
    );
  }

  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={styles.themeIcon}
    >
      <path d="M13.2 9.8A5.5 5.5 0 0 1 6.2 2.8a5.5 5.5 0 1 0 7 7Z" />
    </svg>
  );
}

export function AppNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [theme, setTheme] = useState<ConsoleTheme>('light');

  useEffect(() => {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    const initial: ConsoleTheme =
      saved === 'dark' || document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = initial;
    setTheme(initial);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ConsoleTheme = prev === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage write errors in restricted browsing contexts.
      }
      return next;
    });
  }, []);

  const commandItems = useMemo<CoreCommandItem[]>(
    () => [
      {
        id: 'nav-users',
        label: '팀 멤버 관리',
        description: '/users 화면으로 이동',
        group: '페이지 이동',
        shortcut: 'G U',
        keywords: ['users', 'members', 'team'],
        onSelect: () => router.push('/users'),
      },
      {
        id: 'nav-billing',
        label: '구독 및 청구',
        description: '/billing 화면으로 이동',
        group: '페이지 이동',
        shortcut: 'G B',
        keywords: ['billing', 'invoice', 'plan'],
        onSelect: () => router.push('/billing'),
      },
      {
        id: 'nav-settings',
        label: '워크스페이스 설정',
        description: '/settings 화면으로 이동',
        group: '페이지 이동',
        shortcut: 'G S',
        keywords: ['settings', 'workspace', 'csv', 'slider', 'combobox'],
        onSelect: () => router.push('/settings'),
      },
      {
        id: 'nav-demo',
        label: '제품 데모',
        description: '/demo 화면으로 이동',
        group: '페이지 이동',
        shortcut: 'G D',
        keywords: ['demo', 'showcase'],
        onSelect: () => router.push('/demo'),
      },
      {
        id: 'toggle-theme',
        label: '라이트 / 다크 테마 전환',
        description: '현재 콘솔 색상 테마를 전환합니다.',
        group: '환경 설정',
        shortcut: 'T',
        keywords: ['theme', 'dark', 'light', '다크'],
        onSelect: toggleTheme,
      },
    ],
    [router, toggleTheme],
  );

  return (
    <nav className={styles.nav} aria-label="주 메뉴">
      <span className={styles.brand}>Core Console</span>
      <div className={styles.right}>
        <div className={styles.links}>
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const linkClass = [styles.link, isActive ? styles.linkActive : '']
              .filter(Boolean)
              .join(' ');
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={linkClass}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
        <button
          type="button"
          className={styles.themeBtn}
          aria-label={theme === 'dark' ? '라이트 테마로 전환' : '다크 테마로 전환'}
          onClick={toggleTheme}
        >
          <ThemeIcon theme={theme} />
        </button>
        <button
          type="button"
          className={styles.cmdBtn}
          aria-label="빠른 명령 검색 열기"
          onClick={() => setPaletteOpen(true)}
        >
          <span>빠른 이동</span>
          <kbd className={styles.cmdKbd}>⌘K</kbd>
        </button>
      </div>
      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        items={commandItems}
      />
    </nav>
  );
}
