'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button, Tabs, type CoreTabItem } from '@repo/core/ui';
import { RolePermissionDemo } from './RolePermissionDemo';
import { SseLiveStreamDemo } from './SseLiveStreamDemo';
import type { Theme } from './kit';
import styles from './ProductDemoView.module.css';

const DEMO_THEME_TABS: ReadonlyArray<CoreTabItem> = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export function ProductDemoView() {
  const [theme, setTheme] = useState<Theme>('light');
  const [replayKey, setReplayKey] = useState(0);

  return (
    <section className={styles.showcase} aria-labelledby="demo-showcase-title">
      <header className={styles.hero}>
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>제품 워크플로우 미리보기</p>
          <h1 id="demo-showcase-title" className={styles.title}>
            클릭 몇 번으로 끝나는 팀 권한 관리
          </h1>
          <p className={styles.description}>
            팀 멤버의 권한 변경과 역할 필터링이 실시간으로 반영되는 콘솔 흐름을 자동 시연으로
            확인하세요.
          </p>
        </div>
        <div className={styles.controls}>
          <Link href="/users" className={styles.ctaLink}>
            실제 콘솔에서 체험하기
          </Link>
          <Tabs
            variant="pill"
            ariaLabel="데모 테마"
            value={theme}
            onValueChange={(next) => setTheme(next as Theme)}
            items={DEMO_THEME_TABS}
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setReplayKey((prev) => prev + 1)}
          >
            다시 재생
          </Button>
        </div>
      </header>
      <div className={styles.stageFrame}>
        <RolePermissionDemo key={replayKey} theme={theme} />
      </div>
      <SseLiveStreamDemo />
    </section>
  );
}
