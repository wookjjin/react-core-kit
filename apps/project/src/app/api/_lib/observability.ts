import { NextResponse } from 'next/server';
import { checkRateLimit, verifySameOrigin } from '@/app/api/_lib/security';

export const REQUEST_ID_HEADER = 'x-request-id';

const SAFE_REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{1,128}$/;
const DEFAULT_MUTATION_RATE_LIMIT = 60;
const DEFAULT_RATE_WINDOW_MS = 60_000;

export interface StructuredApiLog {
  level: 'info' | 'warn' | 'error';
  ts: string;
  requestId: string;
  method: string;
  route: string;
  status: number;
  durationMs: number;
}

export interface ApiObservabilityOptions {
  route: string;
  mutating?: boolean;
  rateLimitBucket?: string;
  rateLimitLimit?: number;
  rateLimitWindowMs?: number;
  onLog?: (entry: StructuredApiLog) => void;
}

export interface ApiRequestMeta {
  requestId: string;
}

/** Reuses safe incoming `x-request-id` or allocates a UUIDv4 trace identifier. */
export function getOrCreateRequestId(request: Request): string {
  const incoming = request.headers.get(REQUEST_ID_HEADER)?.trim();
  if (incoming && SAFE_REQUEST_ID_PATTERN.test(incoming)) {
    return incoming;
  }
  return crypto.randomUUID();
}

function emitApiLog(
  entry: StructuredApiLog,
  customLogger?: (entry: StructuredApiLog) => void,
): void {
  if (customLogger) {
    customLogger(entry);
    return;
  }
  if (process.env.NODE_ENV === 'test' && process.env.LOG_API_IN_TEST !== 'true') {
    return;
  }
  const line = JSON.stringify(entry);
  if (entry.level === 'error') {
    console.error(line);
  } else if (entry.level === 'warn') {
    console.warn(line);
  } else {
    console.info(line);
  }
}

function attachResponseHeaders(
  response: Response,
  requestId: string,
  extraHeaders?: Record<string, string>,
): Response {
  try {
    response.headers.set(REQUEST_ID_HEADER, requestId);
    if (extraHeaders) {
      for (const [key, value] of Object.entries(extraHeaders)) {
        if (!response.headers.has(key)) {
          response.headers.set(key, value);
        }
      }
    }
    return response;
  } catch {
    const merged = new Headers(response.headers);
    merged.set(REQUEST_ID_HEADER, requestId);
    if (extraHeaders) {
      for (const [key, value] of Object.entries(extraHeaders)) {
        if (!merged.has(key)) {
          merged.set(key, value);
        }
      }
    }
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: merged,
    });
  }
}

/**
 * Wraps an API route handler with `x-request-id` tracing, structured JSON logging,
 * and (when `mutating: true`) same-origin CSRF + sliding-window rate limiting.
 */
export function withApiObservability<TContext = unknown>(
  options: ApiObservabilityOptions,
  handler: (
    request: Request,
    context: TContext,
    meta: ApiRequestMeta,
  ) => Promise<Response> | Response,
) {
  return async (
    request: Request = new Request('http://127.0.0.1/api/internal'),
    context?: TContext,
  ): Promise<Response> => {
    const startedAt = Date.now();
    const requestId = getOrCreateRequestId(request);
    let extraHeaders: Record<string, string> | undefined;

    if (options.mutating) {
      const csrf = verifySameOrigin(request);
      if (!csrf.ok) {
        const res = attachResponseHeaders(csrf.response, requestId);
        emitApiLog(
          {
            level: 'warn',
            ts: new Date().toISOString(),
            requestId,
            method: request.method,
            route: options.route,
            status: res.status,
            durationMs: Date.now() - startedAt,
          },
          options.onLog,
        );
        return res;
      }

      const rate = checkRateLimit(request, {
        bucket: options.rateLimitBucket ?? 'mutation',
        limit: options.rateLimitLimit ?? DEFAULT_MUTATION_RATE_LIMIT,
        windowMs: options.rateLimitWindowMs ?? DEFAULT_RATE_WINDOW_MS,
      });
      extraHeaders = rate.headers;
      if (!rate.ok) {
        const res = attachResponseHeaders(rate.response, requestId);
        emitApiLog(
          {
            level: 'warn',
            ts: new Date().toISOString(),
            requestId,
            method: request.method,
            route: options.route,
            status: res.status,
            durationMs: Date.now() - startedAt,
          },
          options.onLog,
        );
        return res;
      }
    }

    try {
      const rawResponse = await handler(request, context as TContext, { requestId });
      const res = attachResponseHeaders(rawResponse, requestId, extraHeaders);
      const level = res.status >= 500 ? 'error' : res.status >= 400 ? 'warn' : 'info';
      emitApiLog(
        {
          level,
          ts: new Date().toISOString(),
          requestId,
          method: request.method,
          route: options.route,
          status: res.status,
          durationMs: Date.now() - startedAt,
        },
        options.onLog,
      );
      return res;
    } catch {
      const res = attachResponseHeaders(
        NextResponse.json(
          { code: 'INTERNAL_SERVER_ERROR', message: '서버 내부 오류가 발생했습니다.' },
          { status: 500 },
        ),
        requestId,
        extraHeaders,
      );
      emitApiLog(
        {
          level: 'error',
          ts: new Date().toISOString(),
          requestId,
          method: request.method,
          route: options.route,
          status: 500,
          durationMs: Date.now() - startedAt,
        },
        options.onLog,
      );
      return res;
    }
  };
}
