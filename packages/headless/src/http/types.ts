export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export type QueryParamValue = string | number | boolean | null | undefined;

export type HttpResponseType = 'auto' | 'json' | 'text' | 'blob' | 'arrayBuffer';

export interface HttpRetryContext {
  error: unknown;
  attempt: number;
  request: ResolvedHttpRequest;
}

export interface HttpRetryConfig {
  retries: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  methods?: HttpMethod[];
  statusCodes?: number[];
  respectRetryAfter?: boolean;
  shouldRetry?: (ctx: HttpRetryContext) => boolean;
}

export interface HttpRequestConfig {
  method?: HttpMethod;
  headers?: Record<string, string>;
  params?: Record<string, QueryParamValue>;
  body?: unknown;
  signal?: AbortSignal;
  timeoutMs?: number;
  credentials?: RequestCredentials;
  cache?: RequestCache;
  responseType?: HttpResponseType;
  retry?: HttpRetryConfig;
}

export interface HttpResponse<T = unknown> {
  data: T;
  status: number;
  statusText: string;
  headers: Headers;
}

export interface ResolvedHttpRequest {
  url: string;
  init: RequestInit;
}

export type RequestInterceptor = (
  request: ResolvedHttpRequest,
) => ResolvedHttpRequest | Promise<ResolvedHttpRequest>;

export type ResponseInterceptor = (response: Response) => Response | Promise<Response>;

export interface HttpErrorContext {
  error: unknown;
  request: ResolvedHttpRequest;
  retryRequest: (overrideInit?: RequestInit) => Promise<Response>;
}

export type ErrorInterceptor = (
  context: HttpErrorContext,
) => Response | Promise<Response> | never;

export interface HttpClientConfig {
  baseUrl?: string;
  defaultHeaders?: Record<string, string>;
  credentials?: RequestCredentials;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  retry?: HttpRetryConfig;
  requestInterceptors?: RequestInterceptor[];
  responseInterceptors?: ResponseInterceptor[];
  errorInterceptors?: ErrorInterceptor[];
}

export interface HttpClientInterface {
  request<T>(path: string, config?: HttpRequestConfig): Promise<T>;
  get<T>(path: string, config?: Omit<HttpRequestConfig, 'method' | 'body'>): Promise<T>;
  post<T>(path: string, body?: unknown, config?: Omit<HttpRequestConfig, 'method' | 'body'>): Promise<T>;
  patch<T>(path: string, body?: unknown, config?: Omit<HttpRequestConfig, 'method' | 'body'>): Promise<T>;
  put<T>(path: string, body?: unknown, config?: Omit<HttpRequestConfig, 'method' | 'body'>): Promise<T>;
  delete<T>(path: string, config?: Omit<HttpRequestConfig, 'method' | 'body'>): Promise<T>;
}

export interface SseEvent<T = string> {
  event: string;
  data: T;
  rawData: string;
  id?: string;
  retry?: number;
}

export interface SseReconnectContext {
  error: unknown;
  attempt: number;
}

export interface SseReconnectInfo {
  attempt: number;
  delayMs: number;
  lastEventId?: string;
  error?: unknown;
}

export interface SseReconnectConfig {
  enabled?: boolean;
  maxRetries?: number;
  initialDelayMs?: number;
  maxDelayMs?: number;
  reconnectOnClose?: boolean;
  shouldReconnect?: (ctx: SseReconnectContext) => boolean;
}

export interface HttpSseConfig<T = string>
  extends Omit<HttpRequestConfig, 'responseType' | 'retry'> {
  parseJson?: boolean;
  parseData?: (raw: string, eventName: string) => T;
  lastEventId?: string;
  reconnect?: SseReconnectConfig;
  onOpen?: (response: Response) => void;
  onReconnect?: (info: SseReconnectInfo) => void;
}

export interface SseSubscribeConfig<T = string> extends HttpSseConfig<T> {
  onEvent: (event: SseEvent<T>) => void;
  onError?: (error: unknown) => void;
  onClose?: () => void;
}

export interface SseSubscription {
  close: () => void;
  readonly closed: boolean;
  readonly done: Promise<void>;
}

export interface SseClientInterface {
  sse<T = string>(
    path: string,
    config?: HttpSseConfig<T>,
  ): AsyncGenerator<SseEvent<T>, void, void>;
  subscribeSse<T = string>(path: string, config: SseSubscribeConfig<T>): SseSubscription;
}
