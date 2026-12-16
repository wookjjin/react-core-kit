'use client';

import { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { CommandPalette, type CoreCommandItem } from '@repo/core/ui';
import {
  applyThemeConfigToDocument,
  DEFAULT_THEME_CONFIG,
  resolveAppearance,
  type ConsoleTheme,
  type ConsoleThemeConfig,
} from '@/shared/lib';
import { ThemeCustomizer } from '@/shared/ui/theme-customizer';
import { SessionSwitcher } from '@/shared/ui/session-switcher';
import styles from './AppNav.module.css';

const NAV_ITEMS = [
  { href: '/users', label: '팀 멤버' },
  { href: '/billing', label: '구독 및 청구' },
  { href: '/settings', label: '설정' },
  { href: '/demo', label: '제품 데모' },
] as const;

export type { ConsoleTheme, ConsoleThemeConfig };

export interface AppNavProps {
  initialTheme?: ConsoleTheme;
  initialThemeConfig?: ConsoleThemeConfig;
}

export function AppNav({
  initialTheme = 'light',
  initialThemeConfig,
}: AppNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [themeConfig, setThemeConfig] = useState<ConsoleThemeConfig>(
    () =>
      initialThemeConfig ?? {
        ...DEFAULT_THEME_CONFIG,
        mode: initialTheme,
      },
  );
  const [resolvedTheme, setResolvedTheme] = useState<ConsoleTheme>(initialTheme);

  const handleThemeConfigChange = useCallback((nextConfig: ConsoleThemeConfig) => {
    setThemeConfig(nextConfig);
    const nextResolved = applyThemeConfigToDocument(nextConfig, { skipTransition: true });
    setResolvedTheme(nextResolved);
  }, []);

  const handleResetTheme = useCallback(() => {
    handleThemeConfigChange(DEFAULT_THEME_CONFIG);
  }, [handleThemeConfigChange]);

  const toggleLightDark = useCallback(() => {
    const currentResolved =
      themeConfig.mode === 'system' ? resolveAppearance('system') : resolvedTheme;
    const nextMode: ConsoleTheme = currentResolved === 'dark' ? 'light' : 'dark';
    handleThemeConfigChange({
      ...themeConfig,
      mode: nextMode,
    });
  }, [handleThemeConfigChange, resolvedTheme, themeConfig]);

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
        description: '현재 콘솔 화면 모드를 즉시 전환합니다.',
        group: '환경 설정',
        shortcut: 'T',
        keywords: ['theme', 'dark', 'light', '다크', '팔레트'],
        onSelect: toggleLightDark,
      },
    ],
    [router, toggleLightDark],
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
        <SessionSwitcher />
        <ThemeCustomizer
          config={themeConfig}
          resolvedTheme={resolvedTheme}
          onChange={handleThemeConfigChange}
          onReset={handleResetTheme}
        />
        <button
          type="button"
          className={styles.cmdBtn}
          title="빠른 명령 검색 열기 (⌘K)"
          onClick={() => setPaletteOpen(true)}
        >
          <span>빠른 이동</span>
          <kbd className={styles.cmdKbd} aria-hidden="true">⌘K</kbd>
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
