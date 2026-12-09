'use client';

import { HttpClient } from '@repo/headless/http';

/** Browser/Client-side HttpClient calling Next.js BFF routes or public endpoints. */
export const clientRequest = new HttpClient({
  baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api',
  credentials: 'same-origin',
  timeoutMs: 8000,
});
