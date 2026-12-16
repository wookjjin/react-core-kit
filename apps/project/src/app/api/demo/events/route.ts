import { getOrCreateRequestId, REQUEST_ID_HEADER } from '@/app/api/_lib/observability';

export const dynamic = 'force-dynamic';

interface DemoAuditStreamRecord {
  id: number;
  event: 'audit' | 'complete';
  actor: string;
  action: string;
  target: string;
  tone: 'info' | 'primary' | 'success';
  timestamp: string;
}

const DEMO_AUDIT_STREAM: ReadonlyArray<DemoAuditStreamRecord> = [
  {
    id: 1,
    event: 'audit',
    actor: '김서연',
    action: '역할 정책 검증 시작',
    target: 'RBAC v2',
    tone: 'info',
    timestamp: '2026-12-14T15:00:01.000Z',
  },
  {
    id: 2,
    event: 'audit',
    actor: '박지우',
    action: '역할 변경: 일반 멤버 → 매니저',
    target: 'usr_3',
    tone: 'primary',
    timestamp: '2026-12-14T15:00:02.000Z',
  },
  {
    id: 3,
    event: 'audit',
    actor: '이도현',
    action: '청구서 발행 알림 전송',
    target: 'Enterprise · 월간',
    tone: 'info',
    timestamp: '2026-12-14T15:00:03.000Z',
  },
  {
    id: 4,
    event: 'audit',
    actor: '시스템',
    action: '보안 감사 스냅샷 동기화 완료',
    target: '3/3 워크스페이스',
    tone: 'success',
    timestamp: '2026-12-14T15:00:04.000Z',
  },
  {
    id: 5,
    event: 'complete',
    actor: 'Core Console',
    action: '실시간 감사 스트림 배치 완료',
    target: '총 5건 수신',
    tone: 'success',
    timestamp: '2026-12-14T15:00:05.000Z',
  },
];

function parseIntervalMs(raw: string | null): number {
  if (!raw) return 320;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) return 320;
  return Math.min(1000, Math.max(20, parsed));
}

function parseLastEventId(raw: string | null): number {
  if (!raw) return 0;
  const parsed = Number.parseInt(raw.trim(), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export async function GET(request: Request) {
  const requestId = getOrCreateRequestId(request);
  const url = new URL(request.url);
  const intervalMs = parseIntervalMs(url.searchParams.get('intervalMs'));
  const lastEventId = parseLastEventId(
    request.headers.get('last-event-id') ?? url.searchParams.get('lastEventId'),
  );
  const pendingEvents = DEMO_AUDIT_STREAM.filter((item) => item.id > lastEventId);

  const encoder = new TextEncoder();
  let timerId: ReturnType<typeof setTimeout> | undefined;
  let closed = false;

  const cleanup = () => {
    closed = true;
    if (timerId !== undefined) {
      clearTimeout(timerId);
      timerId = undefined;
    }
  };

  request.signal.addEventListener('abort', cleanup, { once: true });

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let index = 0;

      const enqueueFrame = (item: DemoAuditStreamRecord, includeRetry: boolean) => {
        if (closed) return;
        const lines: string[] = [];
        if (includeRetry) {
          lines.push('retry: 1500');
        }
        lines.push(`id: ${item.id}`);
        lines.push(`event: ${item.event}`);
        lines.push(`data: ${JSON.stringify(item)}`);
        controller.enqueue(encoder.encode(`${lines.join('\n')}\n\n`));
      };

      const pushNext = () => {
        if (closed) return;
        if (index >= pendingEvents.length) {
          cleanup();
          try {
            controller.close();
          } catch {
            // Stream may already be closed/errored.
          }
          return;
        }

        const current = pendingEvents[index]!;
        enqueueFrame(current, index === 0);
        index += 1;

        if (index >= pendingEvents.length) {
          cleanup();
          try {
            controller.close();
          } catch {
            // Stream may already be closed/errored.
          }
          return;
        }

        timerId = setTimeout(pushNext, intervalMs);
      };

      if (pendingEvents.length === 0) {
        controller.enqueue(encoder.encode(': stream up to date\n\n'));
        cleanup();
        controller.close();
        return;
      }

      pushNext();
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
      [REQUEST_ID_HEADER]: requestId,
    },
  });
}
