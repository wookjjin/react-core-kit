import { HttpError } from './HttpError';
import { parseSseStream } from './sseParser';
import type {
  ErrorInterceptor,
  HttpClientConfig,
  HttpClientInterface,
  HttpMethod,
  HttpRequestConfig,
  HttpResponseType,
  HttpRetryConfig,
  HttpSseConfig,
  QueryParamValue,
  RequestInterceptor,
  ResolvedHttpRequest,
  ResponseInterceptor,
  SseClientInterface,
  SseEvent,
  SseSubscribeConfig,
  SseSubscription,
} from './types';

const DEFAULT_RETRY_METHODS: ReadonlyArray<HttpMethod> = ['GET', 'PUT', 'DELETE'];
const DEFAULT_RETRY_STATUS_CODES: ReadonlyArray<number> = [408, 429, 500, 502, 503, 504];
const DEFAULT_BASE_DELAY_MS = 300;
const DEFAULT_MAX_DELAY_MS = 5000;
const DEFAULT_SSE_RECONNECT_MAX_RETRIES = 5;
const DEFAULT_SSE_INITIAL_DELAY_MS = 1000;
const DEFAULT_SSE_MAX_DELAY_MS = 30_000;

function buildUrl(baseUrl: string, path: string, params?: Record<string, QueryParamValue>): string {
  const isAbsolutePath = /^https?:\/\//i.test(path);
  let resolved: string;

  if (isAbsolutePath || !baseUrl) {
    resolved = path;
  } else {
    const cleanBase = baseUrl.replace(/\/+$/, '');
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    resolved = `${cleanBase}${cleanPath}`;
  }

  if (!params) {
    return resolved;
  }

  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) {
      searchParams.set(key, String(value));
    }
  }

  const query = searchParams.toString();
  if (!query) {
    return resolved;
  }

  const separator = resolved.includes('?') ? '&' : '?';
  return `${resolved}${separator}${query}`;
}

function serializeRequestBody(
  body: unknown,
  headers: Record<string, string>,
): BodyInit | undefined {
  if (body === undefined) {
    return undefined;
  }
  if (
    typeof body === 'string' ||
    body instanceof FormData ||
    body instanceof URLSearchParams ||
    body instanceof Blob
  ) {
    return body;
  }
  if (!headers['Content-Type'] && !headers['content-type']) {
    headers['Content-Type'] = 'application/json';
  }
  return JSON.stringify(body);
}

interface ParsedResponseBody {
  body: unknown;
  parseError?: unknown;
}

async function parseResponseBody(
  response: Response,
  responseType: HttpResponseType = 'auto',
): Promise<ParsedResponseBody> {
  if (response.status === 204 || response.status === 205) {
    return { body: undefined };
  }

  if (responseType === 'blob') {
    return { body: await response.blob() };
  }

  if (responseType === 'arrayBuffer') {
    return { body: await response.arrayBuffer() };
  }

  if (responseType === 'text') {
    const text = await response.text();
    return { body: text };
  }

  const contentType = (response.headers.get('content-type') ?? '').toLowerCase();
  if (
    responseType === 'json' ||
    contentType.includes('application/json') ||
    contentType.includes('+json')
  ) {
    const text = await response.text();
    if (!text) {
      return { body: undefined };
    }
    try {
      return { body: JSON.parse(text) };
    } catch (error) {
      return { body: text, parseError: error };
    }
  }

  const text = await response.text();
  return { body: text || undefined };
}

function createAbortError(signal?: AbortSignal): Error {
  if (signal?.reason instanceof Error) {
    return signal.reason;
  }
  return new DOMException('The operation was aborted.', 'AbortError');
}

function combineSignals(signals: ReadonlyArray<AbortSignal | undefined>): AbortSignal | undefined {
  const active = signals.filter((s): s is AbortSignal => s !== undefined);
  if (active.length === 0) {
    return undefined;
  }
  if (active.length === 1) {
    return active[0];
  }
  return AbortSignal.any(active);
}

function parseRetryAfterMs(headerValue: string | null): number | undefined {
  if (!headerValue) return undefined;
  const trimmed = headerValue.trim();
  if (!trimmed) return undefined;

  if (/^\d+$/.test(trimmed)) {
    return Math.max(0, Number.parseInt(trimmed, 10) * 1000);
  }

  const targetMs = Date.parse(trimmed);
  if (Number.isNaN(targetMs)) {
    return undefined;
  }
  return Math.max(0, targetMs - Date.now());
}

function sleepWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(createAbortError(signal));
  }
  if (ms <= 0) {
    return Promise.resolve();
  }

  return new Promise<void>((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timerId);
      reject(createAbortError(signal));
    };

    const timerId = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function computeRetryDelayMs(params: {
  attemptIndex: number;
  error: unknown;
  baseDelayMs: number;
  maxDelayMs: number;
  respectRetryAfter: boolean;
}): number {
  const { attemptIndex, error, baseDelayMs, maxDelayMs, respectRetryAfter } = params;
  if (respectRetryAfter && error instanceof HttpError) {
    const retryAfterMs = parseRetryAfterMs(error.headers?.get('retry-after') ?? null);
    if (retryAfterMs !== undefined) {
      return Math.min(maxDelayMs, retryAfterMs);
    }
  }
  return Math.min(maxDelayMs, baseDelayMs * 2 ** attemptIndex);
}

function isAbortLikeError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

function shouldReconnectForError(error: unknown): boolean {
  if (error instanceof HttpError) {
    return error.status === 408 || error.status === 429 || error.status >= 500;
  }
  return !isAbortLikeError(error);
}

/** Pure fetch-based HTTP & SSE client with interceptors, retries, and per-request extend() cloning. */
export class HttpClient implements HttpClientInterface, SseClientInterface {
  private readonly baseUrl: string;
  private readonly defaultHeaders: Record<string, string>;
  private readonly credentials?: RequestCredentials;
  private readonly timeoutMs?: number;
  private readonly fetchImpl: typeof fetch;
  private readonly retryConfig?: HttpRetryConfig;
  private readonly requestInterceptors: RequestInterceptor[];
  private readonly responseInterceptors: ResponseInterceptor[];
  private readonly errorInterceptors: ErrorInterceptor[];

  constructor(config: HttpClientConfig = {}) {
    this.baseUrl = config.baseUrl ?? '';
    this.defaultHeaders = { ...(config.defaultHeaders ?? {}) };
    this.credentials = config.credentials;
    this.timeoutMs = config.timeoutMs;
    this.fetchImpl = config.fetchImpl ?? ((input, init) => fetch(input, init));
    this.retryConfig = config.retry
      ? {
          ...config.retry,
          methods: config.retry.methods ? [...config.retry.methods] : undefined,
          statusCodes: config.retry.statusCodes ? [...config.retry.statusCodes] : undefined,
        }
      : undefined;
    this.requestInterceptors = [...(config.requestInterceptors ?? [])];
    this.responseInterceptors = [...(config.responseInterceptors ?? [])];
    this.errorInterceptors = [...(config.errorInterceptors ?? [])];
  }

  /** Creates a new isolated HttpClient inheriting base settings with overrides. */
  extend(overrides: HttpClientConfig): HttpClient {
    return new HttpClient({
      baseUrl: overrides.baseUrl ?? this.baseUrl,
      defaultHeaders: {
        ...this.defaultHeaders,
        ...(overrides.defaultHeaders ?? {}),
      },
      credentials: overrides.credentials ?? this.credentials,
      timeoutMs: overrides.timeoutMs ?? this.timeoutMs,
      fetchImpl: overrides.fetchImpl ?? this.fetchImpl,
      retry: overrides.retry ?? this.retryConfig,
      requestInterceptors: [
        ...this.requestInterceptors,
        ...(overrides.requestInterceptors ?? []),
      ],
      responseInterceptors: [
        ...this.responseInterceptors,
        ...(overrides.responseInterceptors ?? []),
      ],
      errorInterceptors: [
        ...this.errorInterceptors,
        ...(overrides.errorInterceptors ?? []),
      ],
    });
  }

  private async runResponseInterceptors(initial: Response): Promise<Response> {
    let response = initial;
    for (const interceptor of this.responseInterceptors) {
      response = await interceptor(response);
    }
    return response;
  }

  private async fetchWithTimeout(
    resolvedRequest: ResolvedHttpRequest,
    externalSignal: AbortSignal | undefined,
    timeoutMs: number | undefined,
  ): Promise<{ response: Response; clearTimer: () => void }> {
    const timeoutController = timeoutMs !== undefined ? new AbortController() : undefined;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    if (timeoutController && timeoutMs !== undefined) {
      timeoutId = setTimeout(
        () => timeoutController.abort(new DOMException('Request timeout', 'TimeoutError')),
        timeoutMs,
      );
    }

    const clearTimer = () => {
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId);
        timeoutId = undefined;
      }
    };

    const signal = combineSignals([
      externalSignal ?? resolvedRequest.init.signal ?? undefined,
      timeoutController?.signal,
    ]);

    try {
      const rawResponse = await this.fetchImpl(resolvedRequest.url, {
        ...resolvedRequest.init,
        signal,
      });
      const response = await this.runResponseInterceptors(rawResponse);
      return { response, clearTimer };
    } catch (error) {
      clearTimer();
      throw error;
    }
  }

  private async recoverViaErrorInterceptors(
    error: unknown,
    resolvedRequest: ResolvedHttpRequest,
    externalSignal: AbortSignal | undefined,
    timeoutMs: number | undefined,
  ): Promise<{ response: Response; clearTimer: () => void }> {
    if (this.errorInterceptors.length === 0) {
      throw error;
    }

    let currentError = error;
    for (const interceptor of this.errorInterceptors) {
      let retriedOnce = false;
      const retryRequest = async (overrideInit?: RequestInit): Promise<Response> => {
        if (retriedOnce) {
          throw new Error('retryRequest() inside an errorInterceptor can only be called once per attempt.');
        }
        retriedOnce = true;

        const nextRequest: ResolvedHttpRequest = overrideInit
          ? {
              url: resolvedRequest.url,
              init: {
                ...resolvedRequest.init,
                ...overrideInit,
                headers: overrideInit.headers ?? resolvedRequest.init.headers,
              },
            }
          : resolvedRequest;

        const result = await this.fetchWithTimeout(nextRequest, externalSignal, timeoutMs);
        result.clearTimer();
        return result.response;
      };

      try {
        const recovered = await interceptor({
          error: currentError,
          request: resolvedRequest,
          retryRequest,
        });
        return { response: recovered, clearTimer: () => {} };
      } catch (nextError) {
        currentError = nextError;
      }
    }

    throw currentError;
  }

  async request<T>(path: string, config: HttpRequestConfig = {}): Promise<T> {
    const method = (config.method ?? 'GET').toUpperCase() as HttpMethod;
    const responseType = config.responseType ?? 'auto';
    const retryConfig = config.retry ?? this.retryConfig;
    const maxRetries = Math.max(0, retryConfig?.retries ?? 0);
    const baseDelayMs = retryConfig?.baseDelayMs ?? DEFAULT_BASE_DELAY_MS;
    const maxDelayMs = retryConfig?.maxDelayMs ?? DEFAULT_MAX_DELAY_MS;
    const allowedStatuses = retryConfig?.statusCodes ?? DEFAULT_RETRY_STATUS_CODES;
    const respectRetryAfter = retryConfig?.respectRetryAfter !== false;
    const methodAllowed = retryConfig?.methods
      ? retryConfig.methods.includes(method)
      : retryConfig?.shouldRetry
        ? true
        : DEFAULT_RETRY_METHODS.includes(method);

    const url = buildUrl(this.baseUrl, path, config.params);
    const timeoutMs = config.timeoutMs ?? this.timeoutMs;

    let attempt = 0;
    while (true) {
      if (config.signal?.aborted) {
        throw createAbortError(config.signal);
      }

      const headers: Record<string, string> = {
        ...this.defaultHeaders,
        ...(config.headers ?? {}),
      };
      const serializedBody = serializeRequestBody(config.body, headers);

      let resolvedRequest: ResolvedHttpRequest = {
        url,
        init: {
          method,
          headers,
          body: serializedBody,
          credentials: config.credentials ?? this.credentials,
          cache: config.cache,
          signal: config.signal,
        },
      };

      try {
        for (const interceptor of this.requestInterceptors) {
          resolvedRequest = await interceptor(resolvedRequest);
        }

        let response: Response;
        let clearTimer: () => void;

        try {
          const fetched = await this.fetchWithTimeout(
            resolvedRequest,
            config.signal,
            timeoutMs,
          );
          response = fetched.response;
          clearTimer = fetched.clearTimer;

          if (!response.ok) {
            const parsedErrorBody = await parseResponseBody(response, responseType);
            clearTimer();
            throw new HttpError({
              status: response.status,
              statusText: response.statusText,
              url: resolvedRequest.url,
              body: parsedErrorBody.body,
              headers: response.headers,
            });
          }
        } catch (primaryError) {
          if (config.signal?.aborted || this.errorInterceptors.length === 0) {
            throw primaryError;
          }

          const recovered = await this.recoverViaErrorInterceptors(
            primaryError,
            resolvedRequest,
            config.signal,
            timeoutMs,
          );
          response = recovered.response;
          clearTimer = recovered.clearTimer;

          if (!response.ok) {
            const parsedRecoveredError = await parseResponseBody(response, responseType);
            clearTimer();
            throw new HttpError({
              status: response.status,
              statusText: response.statusText,
              url: resolvedRequest.url,
              body: parsedRecoveredError.body,
              headers: response.headers,
            });
          }
        }

        try {
          const { body, parseError } = await parseResponseBody(response, responseType);
          if (parseError) {
            throw new HttpError({
              message: `Invalid JSON response (${response.status} ${response.statusText || 'OK'}): ${resolvedRequest.url}`,
              status: response.status,
              statusText: response.statusText || 'Invalid JSON',
              url: resolvedRequest.url,
              body,
              headers: response.headers,
            });
          }

          return body as T;
        } finally {
          clearTimer();
        }
      } catch (error) {
        if (config.signal?.aborted) {
          throw error;
        }

        const isDefaultRetryable =
          error instanceof HttpError
            ? allowedStatuses.includes(error.status)
            : true;

        const canRetry =
          attempt < maxRetries &&
          methodAllowed &&
          (retryConfig?.shouldRetry
            ? retryConfig.shouldRetry({
                error,
                attempt: attempt + 1,
                request: resolvedRequest,
              })
            : isDefaultRetryable);

        if (!canRetry) {
          throw error;
        }

        const delayMs = computeRetryDelayMs({
          attemptIndex: attempt,
          error,
          baseDelayMs,
          maxDelayMs,
          respectRetryAfter,
        });

        await sleepWithAbort(delayMs, config.signal);
        attempt += 1;
      }
    }
  }

  /** Streams Server-Sent Events using fetch ReadableStream with interceptors and optional Last-Event-ID reconnect. */
  async *sse<T = string>(
    path: string,
    config: HttpSseConfig<T> = {},
  ): AsyncGenerator<SseEvent<T>, void, void> {
    const method = (config.method ?? 'GET').toUpperCase() as HttpMethod;
    const url = buildUrl(this.baseUrl, path, config.params);
    const timeoutMs = config.timeoutMs ?? this.timeoutMs;
    const reconnect = config.reconnect;
    const reconnectEnabled = Boolean(reconnect?.enabled);
    const maxRetries = reconnect?.maxRetries ?? DEFAULT_SSE_RECONNECT_MAX_RETRIES;
    const initialDelayMs = reconnect?.initialDelayMs ?? DEFAULT_SSE_INITIAL_DELAY_MS;
    const maxDelayMs = reconnect?.maxDelayMs ?? DEFAULT_SSE_MAX_DELAY_MS;
    const reconnectOnClose = Boolean(reconnect?.reconnectOnClose);

    const streamController = new AbortController();
    const externalSignal = config.signal;
    const onExternalAbort = () => {
      streamController.abort(externalSignal?.reason);
    };

    if (externalSignal) {
      if (externalSignal.aborted) {
        throw createAbortError(externalSignal);
      }
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }

    let trackedLastEventId = config.lastEventId;
    let serverRetryDelayMs: number | undefined;
    let consecutiveFailures = 0;

    try {
      while (true) {
        if (streamController.signal.aborted) {
          return;
        }

        const headers: Record<string, string> = {
          Accept: 'text/event-stream',
          'Cache-Control': 'no-cache',
          ...this.defaultHeaders,
          ...(config.headers ?? {}),
        };
        if (trackedLastEventId !== undefined && trackedLastEventId !== '') {
          headers['Last-Event-ID'] = trackedLastEventId;
        }

        const serializedBody = serializeRequestBody(config.body, headers);
        let resolvedRequest: ResolvedHttpRequest = {
          url,
          init: {
            method,
            headers,
            body: serializedBody,
            credentials: config.credentials ?? this.credentials,
            cache: config.cache ?? 'no-store',
            signal: streamController.signal,
          },
        };

        try {
          for (const interceptor of this.requestInterceptors) {
            resolvedRequest = await interceptor(resolvedRequest);
          }

          let response: Response;
          let clearTimer: () => void;

          try {
            const fetched = await this.fetchWithTimeout(
              resolvedRequest,
              streamController.signal,
              timeoutMs,
            );
            response = fetched.response;
            clearTimer = fetched.clearTimer;

            if (!response.ok) {
              const parsedErrorBody = await parseResponseBody(response, 'auto');
              clearTimer();
              throw new HttpError({
                status: response.status,
                statusText: response.statusText,
                url: resolvedRequest.url,
                body: parsedErrorBody.body,
                headers: response.headers,
              });
            }
          } catch (primaryError) {
            if (streamController.signal.aborted || this.errorInterceptors.length === 0) {
              throw primaryError;
            }

            const recovered = await this.recoverViaErrorInterceptors(
              primaryError,
              resolvedRequest,
              streamController.signal,
              timeoutMs,
            );
            response = recovered.response;
            clearTimer = recovered.clearTimer;

            if (!response.ok) {
              const parsedRecoveredError = await parseResponseBody(response, 'auto');
              clearTimer();
              throw new HttpError({
                status: response.status,
                statusText: response.statusText,
                url: resolvedRequest.url,
                body: parsedRecoveredError.body,
                headers: response.headers,
              });
            }
          }

          // Clear initial connection timeout as soon as response headers arrive.
          clearTimer();

          const contentType = (response.headers.get('content-type') ?? '').toLowerCase();
          if (!contentType.includes('text/event-stream')) {
            const parsedBody = await parseResponseBody(response, 'auto');
            throw new HttpError({
              message: `Expected text/event-stream response, received "${contentType || 'unknown'}" (${response.status} ${response.statusText}): ${resolvedRequest.url}`,
              status: response.status,
              statusText: response.statusText || 'Invalid EventStream Content-Type',
              url: resolvedRequest.url,
              body: parsedBody.body,
              headers: response.headers,
            });
          }

          if (!response.body) {
            throw new HttpError({
              message: `SSE response contained no readable body stream (${resolvedRequest.url})`,
              status: response.status,
              statusText: response.statusText || 'Empty Response Body',
              url: resolvedRequest.url,
              body: undefined,
              headers: response.headers,
            });
          }

          config.onOpen?.(response);

          for await (const rawEvent of parseSseStream(response.body, streamController.signal)) {
            consecutiveFailures = 0;

            if (rawEvent.id !== undefined) {
              trackedLastEventId = rawEvent.id;
            }
            if (rawEvent.retry !== undefined) {
              serverRetryDelayMs = rawEvent.retry;
            }

            let parsedData: T;
            if (config.parseData) {
              parsedData = config.parseData(rawEvent.rawData, rawEvent.event);
            } else if (config.parseJson) {
              try {
                parsedData = JSON.parse(rawEvent.rawData) as T;
              } catch {
                throw new HttpError({
                  message: `Invalid SSE JSON payload on event "${rawEvent.event}": ${resolvedRequest.url}`,
                  status: response.status,
                  statusText: 'Invalid SSE JSON',
                  url: resolvedRequest.url,
                  body: rawEvent.rawData,
                  headers: response.headers,
                });
              }
            } else {
              parsedData = rawEvent.rawData as T;
            }

            yield {
              ...rawEvent,
              data: parsedData,
            };
          }

          if (!reconnectEnabled || !reconnectOnClose || streamController.signal.aborted) {
            return;
          }

          consecutiveFailures += 1;
          if (consecutiveFailures > maxRetries) {
            return;
          }

          const delayMs = Math.min(
            maxDelayMs,
            serverRetryDelayMs ?? initialDelayMs * 2 ** (consecutiveFailures - 1),
          );
          config.onReconnect?.({
            attempt: consecutiveFailures,
            delayMs,
            lastEventId: trackedLastEventId,
          });
          await sleepWithAbort(delayMs, streamController.signal);
        } catch (error) {
          if (streamController.signal.aborted) {
            if (externalSignal?.aborted) {
              throw error;
            }
            return;
          }

          if (!reconnectEnabled) {
            throw error;
          }

          const nextAttempt = consecutiveFailures + 1;
          const allowed = reconnect?.shouldReconnect
            ? reconnect.shouldReconnect({ error, attempt: nextAttempt })
            : shouldReconnectForError(error);

          if (!allowed || nextAttempt > maxRetries) {
            throw error;
          }

          consecutiveFailures = nextAttempt;
          const delayMs = Math.min(
            maxDelayMs,
            serverRetryDelayMs ?? initialDelayMs * 2 ** (consecutiveFailures - 1),
          );
          config.onReconnect?.({
            attempt: consecutiveFailures,
            delayMs,
            lastEventId: trackedLastEventId,
            error,
          });
          await sleepWithAbort(delayMs, streamController.signal);
        }
      }
    } finally {
      externalSignal?.removeEventListener('abort', onExternalAbort);
      streamController.abort();
    }
  }

  /** Callback-based SSE subscription helper designed for useEffect / imperative handlers. */
  subscribeSse<T = string>(
    path: string,
    config: SseSubscribeConfig<T>,
  ): SseSubscription {
    const { onEvent, onError, onClose, signal: externalSignal, ...sseConfig } = config;
    const internalController = new AbortController();
    let isClosed = false;

    const onExternalAbort = () => {
      isClosed = true;
      internalController.abort(externalSignal?.reason);
    };

    if (externalSignal) {
      if (externalSignal.aborted) {
        isClosed = true;
        internalController.abort(externalSignal.reason);
      } else {
        externalSignal.addEventListener('abort', onExternalAbort, { once: true });
      }
    }

    const close = () => {
      if (isClosed) return;
      isClosed = true;
      internalController.abort();
    };

    const done = (async () => {
      try {
        for await (const event of this.sse<T>(path, {
          ...sseConfig,
          signal: internalController.signal,
        })) {
          if (isClosed) break;
          onEvent(event);
        }
      } catch (error) {
        if (!isClosed && !externalSignal?.aborted) {
          onError?.(error);
        }
      } finally {
        isClosed = true;
        externalSignal?.removeEventListener('abort', onExternalAbort);
        onClose?.();
      }
    })();

    return {
      close,
      get closed() {
        return isClosed;
      },
      done,
    };
  }

  get<T>(path: string, config?: Omit<HttpRequestConfig, 'method' | 'body'>): Promise<T> {
    return this.request<T>(path, { ...config, method: 'GET' });
  }

  post<T>(
    path: string,
    body?: unknown,
    config?: Omit<HttpRequestConfig, 'method' | 'body'>,
  ): Promise<T> {
    return this.request<T>(path, { ...config, method: 'POST', body });
  }

  patch<T>(
    path: string,
    body?: unknown,
    config?: Omit<HttpRequestConfig, 'method' | 'body'>,
  ): Promise<T> {
    return this.request<T>(path, { ...config, method: 'PATCH', body });
  }

  put<T>(
    path: string,
    body?: unknown,
    config?: Omit<HttpRequestConfig, 'method' | 'body'>,
  ): Promise<T> {
    return this.request<T>(path, { ...config, method: 'PUT', body });
  }

  delete<T>(path: string, config?: Omit<HttpRequestConfig, 'method' | 'body'>): Promise<T> {
    return this.request<T>(path, { ...config, method: 'DELETE' });
  }
}
