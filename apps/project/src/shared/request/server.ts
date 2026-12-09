import 'server-only';

import { cookies, headers } from 'next/headers';
import { HttpClient } from '@repo/headless/http';

/** Creates an isolated per-request HttpClient for Server Components (prevents token leakage). */
export async function getServerRequest(): Promise<HttpClient> {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);

  const envBaseUrl = process.env.API_BASE_URL;
  const host = headerStore.get('host');
  const proto = headerStore.get('x-forwarded-proto') ?? 'http';
  const baseUrl = envBaseUrl ?? (host ? `${proto}://${host}/api` : 'http://127.0.0.1:3000/api');

  const accessToken = cookieStore.get('access_token')?.value;
  const cookieHeader = cookieStore.toString();

  const defaultHeaders: Record<string, string> = {};
  if (accessToken) {
    defaultHeaders.Authorization = `Bearer ${accessToken}`;
  }
  if (cookieHeader) {
    defaultHeaders.Cookie = cookieHeader;
  }

  return new HttpClient({
    baseUrl,
    defaultHeaders,
    timeoutMs: 8000,
  });
}
