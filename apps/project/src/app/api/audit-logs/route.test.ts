import { describe, expect, it } from 'vitest';
import { GET, dynamic } from './route';

describe('GET /api/audit-logs', () => {
  it('returns seeded audit logs ordered newest-first with storage backend metadata', async () => {
    expect(dynamic).toBe('force-dynamic');

    const response = await GET(new Request('http://127.0.0.1:3000/api/audit-logs'));
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('x-request-id')).toBeTruthy();

    const body = (await response.json()) as {
      items: Array<{ id: number; resource: string }>;
      storage: string;
    };

    expect(body.storage).toBe('memory');
    expect(body.items.length).toBeGreaterThanOrEqual(5);
    expect(body.items[0]!.id).toBeGreaterThan(body.items[1]!.id);
  });

  it('filters audit logs by resource and limit', async () => {
    const response = await GET(
      new Request('http://127.0.0.1:3000/api/audit-logs?resource=users&limit=1'),
    );
    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      items: Array<{ id: number; resource: string }>;
    };

    expect(body.items).toHaveLength(1);
    expect(body.items[0]!.resource).toBe('users');
  });
});
