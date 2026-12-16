import { describe, expect, it } from 'vitest';
import { GET, dynamic } from './route';

describe('GET /api/health', () => {
  it('returns 200 OK with no-store cache header and liveness payload', async () => {
    expect(dynamic).toBe('force-dynamic');

    const response = await GET();
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');

    const body = (await response.json()) as {
      status: string;
      service: string;
      storage: string;
      timestamp: string;
      uptimeSeconds: number;
    };

    expect(body.status).toBe('ok');
    expect(body.service).toBe('core-console');
    expect(body.storage).toBe('memory');
    expect(Number.isNaN(Date.parse(body.timestamp))).toBe(false);
    expect(typeof body.uptimeSeconds).toBe('number');
    expect(body.uptimeSeconds).toBeGreaterThanOrEqual(0);
  });
});
