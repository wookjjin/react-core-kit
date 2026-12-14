import { NextResponse } from 'next/server';
import type { z } from 'zod';

export const MAX_USER_NAME_LENGTH = 80;
export const MAX_EMAIL_LENGTH = 254;
export const MAX_FILE_NAME_LENGTH = 200;

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(email: string): boolean {
  return email.length > 0 && email.length <= MAX_EMAIL_LENGTH && EMAIL_PATTERN.test(email);
}

export interface ApiErrorPayload {
  code: string;
  message: string;
}

export type JsonBodyParseResult =
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; response: NextResponse<ApiErrorPayload> };

export type ValidatedBodyResult<T> =
  | { ok: true; data: T }
  | { ok: false; response: NextResponse<ApiErrorPayload> };

/** Safely parses a JSON object body, returning a 400 INVALID_JSON response on malformed input. */
export async function parseJsonBody(request: Request): Promise<JsonBodyParseResult> {
  let parsed: unknown;
  try {
    parsed = await request.json();
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { code: 'INVALID_JSON', message: '올바른 JSON 요청 본문이 필요합니다.' },
        { status: 400 },
      ),
    };
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return {
      ok: false,
      response: NextResponse.json(
        { code: 'INVALID_JSON', message: '올바른 JSON 요청 본문이 필요합니다.' },
        { status: 400 },
      ),
    };
  }

  return { ok: true, data: parsed as Record<string, unknown> };
}

/** Parses JSON object body and validates it with a Zod schema, mapping first issue to `{ code, message }`. */
export async function parseValidatedBody<TSchema extends z.ZodType>(
  request: Request,
  schema: TSchema,
  mapIssue: (issue: z.core.$ZodIssue) => ApiErrorPayload,
): Promise<ValidatedBodyResult<z.output<TSchema>>> {
  const parsed = await parseJsonBody(request);
  if (!parsed.ok) {
    return parsed;
  }

  const result = schema.safeParse(parsed.data);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    const mapped = firstIssue
      ? mapIssue(firstIssue)
      : { code: 'VALIDATION_ERROR', message: '요청 값이 올바르지 않습니다.' };
    return {
      ok: false,
      response: NextResponse.json(mapped, { status: 400 }),
    };
  }

  return { ok: true, data: result.data };
}
