import { describe, expect, it } from 'vitest';
import { getAuditSubscriberCountForTests } from '@/app/api/_db/auditBus';
import { auditLogRepository } from '@/app/api/_lib/repositories';
import { GET, dynamic } from './route';

describe('GET /api/demo/events', () => {
  it('streams 5 SSE audit events with proper event-stream headers', async () => {
    expect(dynamic).toBe('force-dynamic');

    const response = await GET(
      new Request('http://127.0.0.1:3000/api/demo/events?intervalMs=20'),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('text/event-stream; charset=utf-8');
    expect(response.headers.get('cache-control')).toBe('no-cache, no-transform');

    const text = await response.text();
    expect(text).toContain('retry: 1500');
    expect(text).toContain('id: 1\nevent: audit');
    expect(text).toContain('id: 5\nevent: complete');
    expect(text).toContain('박지우');
  });

  it('resumes stream after Last-Event-ID header without replaying earlier events', async () => {
    const response = await GET(
      new Request('http://127.0.0.1:3000/api/demo/events?intervalMs=20', {
        headers: { 'Last-Event-ID': '3' },
      }),
    );

    const text = await response.text();
    expect(text).not.toContain('id: 1\n');
    expect(text).not.toContain('id: 2\n');
    expect(text).not.toContain('id: 3\n');
    expect(text).toContain('id: 4\nevent: audit');
    expect(text).toContain('id: 5\nevent: complete');
  });

  it('pushes newly appended audit events in real time on mode=live and cleans up listener on abort', async () => {
    const controller = new AbortController();
    const response = await GET(
      new Request('http://127.0.0.1:3000/api/demo/events?mode=live&lastEventId=5&heartbeatMs=1000', {
        signal: controller.signal,
      }),
    );

    expect(response.status).toBe(200);
    expect(response.body).toBeTruthy();
    expect(getAuditSubscriberCountForTests()).toBe(1);

    const reader = response.body!.getReader();
    const decoder = new TextDecoder();

    // Read initial connected comment frame
    const firstChunk = await reader.read();
    expect(decoder.decode(firstChunk.value)).toContain(': connected');

    const appended = await auditLogRepository.append({
      actor: '김서연',
      actorRole: 'admin',
      resource: 'users',
      action: '실시간 SSE 푸시 테스트',
      target: 'usr_99',
      tone: 'primary',
      requestId: 'req-live-sse-test',
    });

    const pushedChunk = await reader.read();
    const pushedText = decoder.decode(pushedChunk.value);
    expect(pushedText).toContain(`id: ${appended.id}\nevent: audit`);
    expect(pushedText).toContain('실시간 SSE 푸시 테스트');

    controller.abort();
    await reader.cancel();
    expect(getAuditSubscriberCountForTests()).toBe(0);
  });
});
