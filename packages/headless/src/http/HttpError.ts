/** HTTP error thrown for non-2xx responses with parsed payload context. */
export class HttpError extends Error {
  readonly status: number;
  readonly statusText: string;
  readonly url: string;
  readonly body: unknown;
  readonly headers?: Headers;

  constructor(params: {
    message?: string;
    status: number;
    statusText: string;
    url: string;
    body: unknown;
    headers?: Headers;
  }) {
    super(params.message ?? `HTTP ${params.status} ${params.statusText} (${params.url})`);
    this.name = 'HttpError';
    this.status = params.status;
    this.statusText = params.statusText;
    this.url = params.url;
    this.body = params.body;
    this.headers = params.headers;
  }
}
