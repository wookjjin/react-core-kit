import 'server-only';

import { cookies, headers } from 'next/headers';
import { HttpClient } from '@repo/headless/http';
import { resolveServerApiBaseUrl } from '@/shared/lib';

/** Creates an isolated per-request HttpClient for Server Components (prevents token leakage). */
export async function getServerRequest(): Promise<HttpClient> {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);

  const baseUrl = resolveServerApiBaseUrl({
    envBaseUrl: process.env.API_BASE_URL,
    requestHost: headerStore.get('host'),
    forwardedProto: headerStore.get('x-forwarded-proto'),
    allowedHosts: process.env.ALLOWED_INTERNAL_HOSTS,
    vercelProductionUrl: process.env.VERCEL_PROJECT_PRODUCTION_URL,
    vercelBranchUrl: process.env.VERCEL_BRANCH_URL,
    vercelUrl: process.env.VERCEL_URL,
    port: process.env.PORT,
  });

  const accessToken = cookieStore.get('access_token')?.value;
  const cookieHeader = cookieStore.toString();
  const requestId = headerStore.get('x-request-id')?.trim();

  const defaultHeaders: Record<string, string> = {};
  if (accessToken) {
    defaultHeaders.Authorization = `Bearer ${accessToken}`;
  }
  if (cookieHeader) {
    defaultHeaders.Cookie = cookieHeader;
  }
  if (requestId) {
    defaultHeaders['x-request-id'] = requestId;
  }

  return new HttpClient({
    baseUrl,
    defaultHeaders,
    timeoutMs: 8000,
  });
}
