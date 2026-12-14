// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { HttpClient } from './HttpClient';
import { HttpError } from './HttpError';
import type { SseEvent } from './types';

function makeSseResponse(
  chunks: ReadonlyArray<string>,
  init: ResponseInit = {},
): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  });
  return new Response(stream, {
    status: init.status ?? 200,
    statusText: init.statusText ?? 'OK',
    headers: {
      'content-type': 'text/event-stream; charset=utf-8',
      ...(init.headers as Record<string, string> | undefined),
    },
  });
}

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

  it('retries idempotent GET requests on 503 with Retry-After and skips POST retries by default', async () => {
    const getFetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response('unavailable', {
          status: 503,
          statusText: 'Service Unavailable',
          headers: { 'retry-after': '0' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      );

    const client = new HttpClient({
      baseUrl: 'https://api.example.com',
      fetchImpl: getFetch,
      retry: { retries: 2, baseDelayMs: 1, maxDelayMs: 10 },
    });

    await expect(client.get<{ ok: boolean }>('/health')).resolves.toEqual({ ok: true });
    expect(getFetch).toHaveBeenCalledTimes(2);

    const postFetch = vi.fn().mockResolvedValue(
      new Response('unavailable', { status: 503, statusText: 'Service Unavailable' }),
    );
    const postClient = client.extend({ fetchImpl: postFetch });
    await expect(postClient.post('/orders', { item: 'pro' })).rejects.toMatchObject({
      status: 503,
    });
    expect(postFetch).toHaveBeenCalledTimes(1);
  });

  it('aborts pending retry immediately when external AbortSignal triggers', async () => {
    const controller = new AbortController();
    const mockFetch = vi.fn().mockRejectedValue(new TypeError('network down'));
    const client = new HttpClient({
      baseUrl: 'https://api.example.com',
      fetchImpl: mockFetch,
    });

    const promise = client.get('/slow', {
      signal: controller.signal,
      retry: { retries: 3, baseDelayMs: 5000 },
    });

    setTimeout(() => controller.abort(new Error('user-cancelled')), 15);
    await expect(promise).rejects.toThrow('user-cancelled');
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('recovers 401 via errorInterceptors retryRequest once and isolates extend()', async () => {
    let refreshed = false;
    const mockFetch = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      const auth = new Headers(init?.headers).get('Authorization');
      if (auth === 'Bearer expired') {
        return new Response(JSON.stringify({ code: 'UNAUTHORIZED' }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ user: 'alice' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });

    const client = new HttpClient({
      baseUrl: 'https://api.example.com',
      defaultHeaders: { Authorization: 'Bearer expired' },
      fetchImpl: mockFetch,
      errorInterceptors: [
        async ({ error, request, retryRequest }) => {
          if (error instanceof HttpError && error.status === 401 && !refreshed) {
            refreshed = true;
            return retryRequest({
              headers: {
                ...(request.init.headers as Record<string, string>),
                Authorization: 'Bearer fresh',
              },
            });
          }
          throw error;
        },
      ],
    });

    await expect(client.get<{ user: string }>('/me')).resolves.toEqual({ user: 'alice' });
    expect(mockFetch).toHaveBeenCalledTimes(2);

    // Without refresh recovery, plain client throws 401 cleanly
    const plain = new HttpClient({
      baseUrl: 'https://api.example.com',
      defaultHeaders: { Authorization: 'Bearer expired' },
      fetchImpl: mockFetch,
    });
    await expect(plain.get('/me')).rejects.toMatchObject({ status: 401 });
  });

  it('supports explicit responseType (text, blob, arrayBuffer)', async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce(new Response('plain-text', { status: 200 }))
      .mockResolvedValueOnce(new Response('blob-data', { status: 200 }))
      .mockResolvedValueOnce(new Response('ab-data', { status: 200 }));

    const client = new HttpClient({
      baseUrl: 'https://api.example.com',
      fetchImpl: mockFetch,
    });

    expect(await client.get<string>('/txt', { responseType: 'text' })).toBe('plain-text');
    const blob = await client.get<Blob>('/file', { responseType: 'blob' });
    expect(await blob.text()).toBe('blob-data');
    const buf = await client.get<ArrayBuffer>('/bin', { responseType: 'arrayBuffer' });
    expect(new TextDecoder().decode(buf)).toBe('ab-data');
  });

  it('streams SSE events via POST with JSON body and custom headers', async () => {
    const mockFetch = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      expect(init?.method).toBe('POST');
      expect(headers.get('Accept')).toBe('text/event-stream');
      expect(headers.get('Authorization')).toBe('Bearer stream-token');
      expect(init?.body).toBe(JSON.stringify({ topic: 'audit' }));

      return makeSseResponse([
        'id: 1\nevent: audit\ndata: {"step":"start"}\n\n',
        'id: 2\nevent: complete\ndata: {"step":"done"}\n\n',
      ]);
    });

    const client = new HttpClient({
      baseUrl: 'https://api.example.com',
      defaultHeaders: { Authorization: 'Bearer stream-token' },
      fetchImpl: mockFetch,
    });

    const received: Array<SseEvent<{ step: string }>> = [];
    for await (const event of client.sse<{ step: string }>('/stream', {
      method: 'POST',
      body: { topic: 'audit' },
      parseJson: true,
    })) {
      received.push(event);
    }

    expect(received).toHaveLength(2);
    expect(received[0]).toMatchObject({ event: 'audit', id: '1', data: { step: 'start' } });
    expect(received[1]).toMatchObject({ event: 'complete', id: '2', data: { step: 'done' } });
  });

  it('rejects non-event-stream responses and reconnects SSE with Last-Event-ID', async () => {
    const badFetch = vi.fn().mockResolvedValue(
      new Response('<html>Login</html>', {
        status: 200,
        headers: { 'content-type': 'text/html' },
      }),
    );
    const badClient = new HttpClient({ baseUrl: 'https://api.example.com', fetchImpl: badFetch });
    const iter = badClient.sse('/events');
    await expect(iter.next()).rejects.toMatchObject({ name: 'HttpError', status: 200 });

    let callCount = 0;
    const reconnectFetch = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      callCount += 1;
      const headers = new Headers(init?.headers);
      if (callCount === 1) {
        return makeSseResponse(['id: 10\nretry: 5\ndata: part-1\n\n']);
      }
      expect(headers.get('Last-Event-ID')).toBe('10');
      if (callCount === 2) {
        return new Response('server busy', { status: 503 });
      }
      return makeSseResponse(['id: 11\ndata: part-2\n\n']);
    });

    const client = new HttpClient({
      baseUrl: 'https://api.example.com',
      fetchImpl: reconnectFetch,
    });

    const events: Array<SseEvent<string>> = [];
    const onReconnect = vi.fn();

    await new Promise<void>((resolve, reject) => {
      const sub = client.subscribeSse('/events', {
        reconnect: {
          enabled: true,
          maxRetries: 3,
          initialDelayMs: 5,
          maxDelayMs: 20,
          reconnectOnClose: true,
        },
        onReconnect,
        onEvent(event) {
          events.push(event);
          if (event.id === '11') {
            sub.close();
          }
        },
        onError: reject,
        onClose: resolve,
      });
    });

    expect(events.map((e) => `${e.id}:${e.data}`)).toEqual(['10:part-1', '11:part-2']);
    expect(onReconnect).toHaveBeenCalledTimes(2);
    expect(reconnectFetch).toHaveBeenCalledTimes(3);
  });
});
