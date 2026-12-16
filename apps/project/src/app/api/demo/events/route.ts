import { subscribeAuditEvents } from '@/app/api/_db/auditBus';
import { getOrCreateRequestId, REQUEST_ID_HEADER } from '@/app/api/_lib/observability';
import { auditLogRepository } from '@/app/api/_lib/repositories';
import type { AuditLogRecord } from '@/app/api/_mock/auditStore';

export const dynamic = 'force-dynamic';

function parseBoundedInt(
  raw: string | null,
  fallback: number,
  min: number,
  max: number,
): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function parseLastEventId(raw: string | null): number {
  if (!raw) return 0;
  const parsed = Number.parseInt(raw.trim(), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function formatSseFrame(record: AuditLogRecord, includeRetry: boolean): string {
  const lines: string[] = [];
  if (includeRetry) {
    lines.push('retry: 1500');
  }
  lines.push(`id: ${record.id}`);
  lines.push(`event: ${record.event}`);
  lines.push(
    `data: ${JSON.stringify({
      id: record.id,
      event: record.event,
      actor: record.actor,
      actorRole: record.actorRole,
      resource: record.resource,
      action: record.action,
      target: record.target,
      tone: record.tone,
      requestId: record.requestId,
      timestamp: record.timestamp,
    })}`,
  );
  return `${lines.join('\n')}\n\n`;
}

export async function GET(request: Request) {
  const requestId = getOrCreateRequestId(request);
  const url = new URL(request.url);
  const mode = url.searchParams.get('mode') === 'live' ? 'live' : 'batch';
  const intervalMs = parseBoundedInt(url.searchParams.get('intervalMs'), 320, 20, 1000);
  const heartbeatMs = parseBoundedInt(url.searchParams.get('heartbeatMs'), 20_000, 1000, 60_000);
  const lastEventId = parseLastEventId(
    request.headers.get('last-event-id') ?? url.searchParams.get('lastEventId'),
  );

  const pendingEvents = await auditLogRepository.list({
    afterId: lastEventId > 0 ? lastEventId : undefined,
    order: 'asc',
  });

  const encoder = new TextEncoder();
  let timerId: ReturnType<typeof setTimeout> | undefined;
  let heartbeatId: ReturnType<typeof setInterval> | undefined;
  let unsubscribe: (() => void) | undefined;
  let closed = false;

  const cleanup = () => {
    closed = true;
    if (timerId !== undefined) {
      clearTimeout(timerId);
      timerId = undefined;
    }
    if (heartbeatId !== undefined) {
      clearInterval(heartbeatId);
      heartbeatId = undefined;
    }
    if (unsubscribe) {
      unsubscribe();
      unsubscribe = undefined;
    }
  };

  request.signal.addEventListener('abort', cleanup, { once: true });

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let lastSentId = lastEventId;

      const enqueueRecord = (item: AuditLogRecord, includeRetry: boolean) => {
        if (closed || item.id <= lastSentId) return;
        lastSentId = item.id;
        try {
          controller.enqueue(encoder.encode(formatSseFrame(item, includeRetry)));
        } catch {
          cleanup();
        }
      };

      if (mode === 'live') {
        if (pendingEvents.length === 0) {
          controller.enqueue(encoder.encode('retry: 1500\n: connected\n\n'));
        } else {
          pendingEvents.forEach((item, index) => {
            enqueueRecord(item, index === 0);
          });
        }

        unsubscribe = subscribeAuditEvents((record) => {
          enqueueRecord(record, false);
        });

        heartbeatId = setInterval(() => {
          if (closed) return;
          try {
            controller.enqueue(encoder.encode(': heartbeat\n\n'));
          } catch {
            cleanup();
          }
        }, heartbeatMs);
        return;
      }

      let index = 0;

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
        enqueueRecord(current, index === 0);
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
