export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export type QueryParamValue = string | number | boolean | null | undefined;

export interface HttpRequestConfig {
  method?: HttpMethod;
  headers?: Record<string, string>;
  params?: Record<string, QueryParamValue>;
  body?: unknown;
  signal?: AbortSignal;
  timeoutMs?: number;
  credentials?: RequestCredentials;
  cache?: RequestCache;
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

export interface HttpClientConfig {
  baseUrl?: string;
  defaultHeaders?: Record<string, string>;
  credentials?: RequestCredentials;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  requestInterceptors?: RequestInterceptor[];
  responseInterceptors?: ResponseInterceptor[];
}

export interface HttpClientInterface {
  request<T>(path: string, config?: HttpRequestConfig): Promise<T>;
  get<T>(path: string, config?: Omit<HttpRequestConfig, 'method' | 'body'>): Promise<T>;
  post<T>(path: string, body?: unknown, config?: Omit<HttpRequestConfig, 'method' | 'body'>): Promise<T>;
  patch<T>(path: string, body?: unknown, config?: Omit<HttpRequestConfig, 'method' | 'body'>): Promise<T>;
  put<T>(path: string, body?: unknown, config?: Omit<HttpRequestConfig, 'method' | 'body'>): Promise<T>;
  delete<T>(path: string, config?: Omit<HttpRequestConfig, 'method' | 'body'>): Promise<T>;
}
