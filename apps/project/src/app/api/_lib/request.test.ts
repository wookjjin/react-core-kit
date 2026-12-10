import { describe, expect, it } from 'vitest';
import { POST as createUser } from '@/app/api/users/route';
import { PATCH as updateUserRole } from '@/app/api/users/[id]/role/route';
import { POST as bulkImportSettings } from '@/app/api/settings/bulk-import/route';
import { parseJsonBody } from './request';

function createRawRequest(url: string, method: string, body: string): Request {
  return new Request(url, {
    method,
    headers: { 'content-type': 'application/json' },
    body,
  });
}

describe('parseJsonBody & API route validation', () => {
  it('returns 400 INVALID_JSON on malformed, array, null, or empty bodies', async () => {
    for (const rawBody of ['{broken', '', '[]', 'null', '"text"']) {
      const parsed = await parseJsonBody(createRawRequest('http://localhost/api/test', 'POST', rawBody));
      expect(parsed.ok).toBe(false);
      if (!parsed.ok) {
        expect(parsed.response.status).toBe(400);
        await expect(parsed.response.json()).resolves.toEqual({
          code: 'INVALID_JSON',
          message: '올바른 JSON 요청 본문이 필요합니다.',
        });
      }
    }

    const valid = await parseJsonBody(
      createRawRequest('http://localhost/api/test', 'POST', JSON.stringify({ ok: true })),
    );
    expect(valid).toEqual({ ok: true, data: { ok: true } });
  });

  it('rejects malformed JSON, overly long names, and invalid emails in POST /api/users', async () => {
    const malformed = await createUser(
      createRawRequest('http://localhost/api/users', 'POST', '{bad-json'),
    );
    expect(malformed.status).toBe(400);
    await expect(malformed.json()).resolves.toMatchObject({ code: 'INVALID_JSON' });

    const invalidEmail = await createUser(
      createRawRequest(
        'http://localhost/api/users',
        'POST',
        JSON.stringify({ name: '홍길동', email: '@', role: 'member' }),
      ),
    );
    expect(invalidEmail.status).toBe(400);
    await expect(invalidEmail.json()).resolves.toMatchObject({ code: 'INVALID_EMAIL' });

    const longName = await createUser(
      createRawRequest(
        'http://localhost/api/users',
        'POST',
        JSON.stringify({ name: '가'.repeat(81), email: 'hong@example.com', role: 'member' }),
      ),
    );
    expect(longName.status).toBe(400);
    await expect(longName.json()).resolves.toMatchObject({ code: 'INVALID_NAME' });
  });

  it('returns consistent { code, message } responses in PATCH /api/users/[id]/role', async () => {
    const malformed = await updateUserRole(
      createRawRequest('http://localhost/api/users/usr_1/role', 'PATCH', '{bad'),
      { params: Promise.resolve({ id: 'usr_1' }) },
    );
    expect(malformed.status).toBe(400);
    await expect(malformed.json()).resolves.toMatchObject({ code: 'INVALID_JSON' });

    const invalidRole = await updateUserRole(
      createRawRequest('http://localhost/api/users/usr_1/role', 'PATCH', JSON.stringify({ role: 'owner' })),
      { params: Promise.resolve({ id: 'usr_1' }) },
    );
    expect(invalidRole.status).toBe(400);
    await expect(invalidRole.json()).resolves.toEqual({
      code: 'INVALID_ROLE',
      message: '올바른 역할을 선택해 주세요.',
    });

    const notFound = await updateUserRole(
      createRawRequest(
        'http://localhost/api/users/usr_missing/role',
        'PATCH',
        JSON.stringify({ role: 'admin' }),
      ),
      { params: Promise.resolve({ id: 'usr_missing' }) },
    );
    expect(notFound.status).toBe(404);
    await expect(notFound.json()).resolves.toEqual({
      code: 'USER_NOT_FOUND',
      message: '사용자를 찾을 수 없습니다.',
    });
  });

  it('rejects malformed JSON and path separators in POST /api/settings/bulk-import', async () => {
    const malformed = await bulkImportSettings(
      createRawRequest('http://localhost/api/settings/bulk-import', 'POST', '{bad'),
    );
    expect(malformed.status).toBe(400);
    await expect(malformed.json()).resolves.toMatchObject({ code: 'INVALID_JSON' });

    const traversal = await bulkImportSettings(
      createRawRequest(
        'http://localhost/api/settings/bulk-import',
        'POST',
        JSON.stringify({ fileName: '../evil.csv', rowCount: 10 }),
      ),
    );
    expect(traversal.status).toBe(400);
    await expect(traversal.json()).resolves.toMatchObject({ code: 'INVALID_CSV_FILE' });
  });
});
