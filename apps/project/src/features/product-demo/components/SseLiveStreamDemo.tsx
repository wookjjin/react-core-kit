'use client';

import { Alert, Badge, Button, EmptyState, type BadgeVariant } from '@repo/core/ui';
import { useSseDemo } from '@/features/product-demo/hooks/useSseDemo';
import type { SseDemoStatus } from '@/features/product-demo/model/sseDemo.types';
import styles from './SseLiveStreamDemo.module.css';

const STATUS_BADGE_MAP: Record<SseDemoStatus, { label: string; variant: BadgeVariant }> = {
  idle: { label: '대기 중', variant: 'neutral' },
  connecting: { label: '연결 중', variant: 'warning' },
  streaming: { label: '수신 중', variant: 'warning' },
  completed: { label: '완료', variant: 'success' },
  stopped: { label: '중단됨', variant: 'neutral' },
  error: { label: '오류', variant: 'danger' },
};

/** Live SSE audit stream section powered by @repo/headless/http subscribeSse(). */
export function SseLiveStreamDemo() {
  const { mode, setMode, status, events, lastEventId, error, start, resume, stop, reset } =
    useSseDemo();
  const statusMeta = STATUS_BADGE_MAP[status];
  const isActive = status === 'connecting' || status === 'streaming';
  const canResume = !isActive && Boolean(lastEventId) && status !== 'completed';

  return (
    <section className={styles.panel} aria-labelledby="sse-demo-title">
      <header className={styles.header}>
        <div className={styles.headingGroup}>
          <div className={styles.titleRow}>
            <h2 id="sse-demo-title" className={styles.title}>
              실시간 감사 로그 스트림 (SSE)
            </h2>
            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
          </div>
          <p className={styles.description}>
            {mode === 'live' ? (
              <>
                <code>실시간 구독(Live)</code> 모드입니다. <code>/users</code> ·{' '}
                <code>/billing</code> · <code>/settings</code> 변경 이벤트가 즉시 푸시됩니다.
              </>
            ) : (
              <>
                <code>@repo/headless/http</code>의 Fetch <code>ReadableStream</code> 기반 SSE
                클라이언트와 <code>Last-Event-ID</code> 이어받기를 직접 실행해 보세요.
              </>
            )}
          </p>
        </div>

        <div className={styles.toolbar}>
          <div className={styles.metaRow}>
            <div className={styles.modeGroup} role="group" aria-label="스트림 모드 선택">
              <Button
                variant={mode === 'batch' ? 'primary' : 'secondary'}
                size="sm"
                aria-pressed={mode === 'batch'}
                onClick={() => setMode('batch')}
              >
                배치 재생
              </Button>
              <Button
                variant={mode === 'live' ? 'primary' : 'secondary'}
                size="sm"
                aria-pressed={mode === 'live'}
                onClick={() => setMode('live')}
              >
                실시간 구독(Live)
              </Button>
            </div>
            <span className={styles.metaCounter}>
              Last-Event-ID: <strong>{lastEventId ?? '-'}</strong> · 수신{' '}
              <strong>{events.length}</strong>건
            </span>
          </div>
          <div className={styles.actions}>
            <Button
              variant="primary"
              size="sm"
              loading={status === 'connecting'}
              disabled={isActive}
              onClick={start}
            >
              스트림 시작
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={!canResume}
              onClick={resume}
            >
              이어서 받기
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={!isActive}
              onClick={stop}
            >
              중단
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={events.length === 0 && !error && status === 'idle'}
              onClick={reset}
            >
              초기화
            </Button>
          </div>
        </div>
      </header>

      {error ? (
        <div className={styles.alertWrap}>
          <Alert variant="danger" title="SSE 연결 오류">
            {error}
          </Alert>
        </div>
      ) : null}

      <div className={styles.body}>
        {events.length === 0 ? (
          <EmptyState
            compact
            title="아직 수신된 스트림 이벤트가 없습니다"
            description="‘스트림 시작’을 누르면 /api/demo/events에서 감사 이벤트를 실시간으로 스트리밍합니다."
          />
        ) : (
          <ol className={styles.feed} aria-live="polite">
            {events.map((item) => (
              <li key={item.id} className={styles.row}>
                <div className={styles.rowMain}>
                  <span className={styles.eventId}>#{item.id}</span>
                  <Badge variant={item.tone}>{item.eventLabel}</Badge>
                  <span className={styles.actor}>{item.actor}</span>
                  <span className={styles.action}>{item.action}</span>
                </div>
                <div className={styles.rowMeta}>
                  <span className={styles.target}>{item.target}</span>
                  <time className={styles.time} dateTime={item.timeLabel}>
                    {item.timeLabel}
                  </time>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
