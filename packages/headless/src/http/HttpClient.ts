import { HttpError } from './HttpError';
import type {
  HttpClientConfig,
  HttpClientInterface,
  HttpRequestConfig,
  QueryParamValue,
  RequestInterceptor,
  ResolvedHttpRequest,
  ResponseInterceptor,
} from './types';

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

interface ParsedResponseBody {
  body: unknown;
  parseError?: unknown;
}

async function parseResponseBody(response: Response): Promise<ParsedResponseBody> {
  if (response.status === 204 || response.status === 205) {
    return { body: undefined };
  }

  const contentType = (response.headers.get('content-type') ?? '').toLowerCase();
  if (contentType.includes('application/json') || contentType.includes('+json')) {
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

/** Pure fetch-based HTTP client with interceptors and per-request cloning via extend(). */
export class HttpClient implements HttpClientInterface {
  private readonly baseUrl: string;
  private readonly defaultHeaders: Record<string, string>;
  private readonly credentials?: RequestCredentials;
  private readonly timeoutMs?: number;
  private readonly fetchImpl: typeof fetch;
  private readonly requestInterceptors: RequestInterceptor[];
  private readonly responseInterceptors: ResponseInterceptor[];

  constructor(config: HttpClientConfig = {}) {
    this.baseUrl = config.baseUrl ?? '';
    this.defaultHeaders = { ...(config.defaultHeaders ?? {}) };
    this.credentials = config.credentials;
    this.timeoutMs = config.timeoutMs;
    this.fetchImpl = config.fetchImpl ?? ((input, init) => fetch(input, init));
    this.requestInterceptors = [...(config.requestInterceptors ?? [])];
    this.responseInterceptors = [...(config.responseInterceptors ?? [])];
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
      requestInterceptors: [
        ...this.requestInterceptors,
        ...(overrides.requestInterceptors ?? []),
      ],
      responseInterceptors: [
        ...this.responseInterceptors,
        ...(overrides.responseInterceptors ?? []),
      ],
    });
  }

  async request<T>(path: string, config: HttpRequestConfig = {}): Promise<T> {
    const url = buildUrl(this.baseUrl, path, config.params);
    const headers: Record<string, string> = {
      ...this.defaultHeaders,
      ...(config.headers ?? {}),
    };

    let serializedBody: BodyInit | undefined;
    if (config.body !== undefined) {
      if (
        typeof config.body === 'string' ||
        config.body instanceof FormData ||
        config.body instanceof URLSearchParams ||
        config.body instanceof Blob
      ) {
        serializedBody = config.body;
      } else {
        if (!headers['Content-Type'] && !headers['content-type']) {
          headers['Content-Type'] = 'application/json';
        }
        serializedBody = JSON.stringify(config.body);
      }
    }

    const timeoutMs = config.timeoutMs ?? this.timeoutMs;
    const timeoutController = timeoutMs !== undefined ? new AbortController() : undefined;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    if (timeoutController && timeoutMs !== undefined) {
      timeoutId = setTimeout(() => timeoutController.abort(), timeoutMs);
    }

    const signal =
      config.signal && timeoutController
        ? AbortSignal.any([config.signal, timeoutController.signal])
        : (config.signal ?? timeoutController?.signal);

    let resolvedRequest: ResolvedHttpRequest = {
      url,
      init: {
        method: config.method ?? 'GET',
        headers,
        body: serializedBody,
        credentials: config.credentials ?? this.credentials,
        cache: config.cache,
        signal,
      },
    };

    try {
      for (const interceptor of this.requestInterceptors) {
        resolvedRequest = await interceptor(resolvedRequest);
      }

      let response = await this.fetchImpl(resolvedRequest.url, resolvedRequest.init);

      for (const interceptor of this.responseInterceptors) {
        response = await interceptor(response);
      }

      const { body, parseError } = await parseResponseBody(response);

      if (!response.ok) {
        throw new HttpError({
          status: response.status,
          statusText: response.statusText,
          url: resolvedRequest.url,
          body,
        });
      }

      if (parseError) {
        throw new HttpError({
          message: `Invalid JSON response (${response.status} ${response.statusText || 'OK'}): ${resolvedRequest.url}`,
          status: response.status,
          statusText: response.statusText || 'Invalid JSON',
          url: resolvedRequest.url,
          body,
        });
      }

      return body as T;
    } finally {
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId);
      }
    }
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
