import { describe, expect, it } from 'vitest';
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
});
