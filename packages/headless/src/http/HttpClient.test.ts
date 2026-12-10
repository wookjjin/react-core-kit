// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { HttpClient } from './HttpClient';
import { HttpError } from './HttpError';

describe('HttpClient', () => {
  it('resolves baseUrl, serializes query params, and parses JSON', async () => {
    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      expect(String(input)).toBe('https://api.example.com/users?role=admin&active=true');
      return new Response(JSON.stringify([{ id: '1' }]), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });

    const client = new HttpClient({
      baseUrl: 'https://api.example.com/',
      fetchImpl: mockFetch,
    });

    const result = await client.get<Array<{ id: string }>>('/users', {
      params: { role: 'admin', active: true, skipped: undefined },
    });

    expect(result).toEqual([{ id: '1' }]);
  });

  it('applies request interceptors and keeps extend() instances isolated', async () => {
    const capturedAuthHeaders: Array<string | null> = [];
    const mockFetch = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      capturedAuthHeaders.push(headers.get('Authorization'));
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });

    const baseClient = new HttpClient({
      baseUrl: 'https://api.example.com',
      fetchImpl: mockFetch,
    });

    const reqA = baseClient.extend({
      requestInterceptors: [
        (req) => ({
          ...req,
          init: {
            ...req.init,
            headers: {
              ...(req.init.headers as Record<string, string>),
              Authorization: 'Bearer token-a',
            },
          },
        }),
      ],
    });

    const reqB = baseClient.extend({
      defaultHeaders: { Authorization: 'Bearer token-b' },
    });

    await reqA.get('/me');
    await reqB.get('/me');
    await baseClient.get('/me');

    expect(capturedAuthHeaders).toEqual(['Bearer token-a', 'Bearer token-b', null]);
  });

  it('throws HttpError with parsed response body on non-2xx status', async () => {
    const mockFetch = vi.fn(async () => {
      return new Response(JSON.stringify({ message: 'Forbidden' }), {
        status: 403,
        statusText: 'Forbidden',
        headers: { 'content-type': 'application/json' },
      });
    });

    const client = new HttpClient({
      baseUrl: 'https://api.example.com',
      fetchImpl: mockFetch,
    });

    await expect(client.patch('/users/1/role', { role: 'admin' })).rejects.toMatchObject({
      name: 'HttpError',
      status: 403,
      body: { message: 'Forbidden' },
    });

    try {
      await client.get('/fail');
    } catch (error) {
      expect(error).toBeInstanceOf(HttpError);
    }
  });

  it('wraps malformed JSON responses in HttpError instead of throwing raw SyntaxError', async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response('<html>Bad Gateway</html>', {
          status: 502,
          statusText: 'Bad Gateway',
          headers: { 'content-type': 'application/json; charset=utf-8' },
        }),
      )
      .mockResolvedValueOnce(
        new Response('{"broken":', {
          status: 200,
          statusText: 'OK',
          headers: { 'content-type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ code: 'VALIDATION_FAILED', title: 'Unprocessable' }), {
          status: 422,
          statusText: 'Unprocessable Entity',
          headers: { 'content-type': 'application/problem+json' },
        }),
      );

    const client = new HttpClient({
      baseUrl: 'https://api.example.com',
      fetchImpl: mockFetch,
    });

    await expect(client.get('/gateway-error')).rejects.toMatchObject({
      name: 'HttpError',
      status: 502,
      body: '<html>Bad Gateway</html>',
    });

    await expect(client.get('/broken-200')).rejects.toMatchObject({
      name: 'HttpError',
      status: 200,
      body: '{"broken":',
    });

    await expect(client.post('/validate', {})).rejects.toMatchObject({
      name: 'HttpError',
      status: 422,
      body: { code: 'VALIDATION_FAILED', title: 'Unprocessable' },
    });
  });
});
