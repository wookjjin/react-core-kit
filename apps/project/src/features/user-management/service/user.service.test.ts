import { describe, expect, it, vi } from 'vitest';
import { HttpError, type HttpClientInterface } from '@repo/headless/http';
import type { UserDto } from '@/features/user-management/model/user.types';
import { createUserService, filterUsersByRole } from './user.service';
import {
  buildUserQueryString,
  DEFAULT_USER_QUERY,
  parseUserQueryParams,
} from './userQuery';

function createFakeHttp(overrides: Partial<HttpClientInterface> = {}): HttpClientInterface {
  return {
    request: vi.fn(),
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    ...overrides,
  };
}

describe('user.service', () => {
  it('maps UserDto list to domain models and filters by role', async () => {
    const mockDtos: UserDto[] = [
      {
        id: 'u1',
        name: '  홍길동 ',
        email: 'HONG@EXAMPLE.COM',
        role: 'admin',
        status: 'active',
        joined_at: '2025-05-01T10:00:00.000Z',
      },
      {
        id: 'u2',
        name: '김영희',
        email: 'kim@example.com',
        role: 'member',
        status: 'invited',
        joined_at: '2025-06-15T10:00:00.000Z',
      },
    ];

    const http = createFakeHttp({
      get: vi.fn().mockResolvedValue(mockDtos),
    });

    const service = createUserService(http);
    const result = await service.listUsers();

    expect(result).toEqual({
      ok: true,
      data: [
        {
          id: 'u1',
          displayName: '홍길동',
          email: 'hong@example.com',
          role: 'admin',
          roleLabel: '관리자',
          status: 'active',
          isActive: true,
          joinedAtLabel: '2025-05-01',
        },
        {
          id: 'u2',
          displayName: '김영희',
          email: 'kim@example.com',
          role: 'member',
          roleLabel: '일반 멤버',
          status: 'invited',
          isActive: false,
          joinedAtLabel: '2025-06-15',
        },
      ],
    });

    if (result.ok) {
      expect(filterUsersByRole(result.data, 'admin')).toHaveLength(1);
      expect(filterUsersByRole(result.data, 'all')).toHaveLength(2);
    }
  });

  it('absorbs HttpError when listing users fails', async () => {
    const http = createFakeHttp({
      get: vi.fn().mockRejectedValue(
        new HttpError({ status: 500, statusText: 'Internal Server Error', url: '/users', body: null }),
      ),
    });

    const result = await createUserService(http).listUsers();
    expect(result).toEqual({
      ok: false,
      errorCode: 'HTTP_500',
      message: '초기 사용자 목록을 불러오지 못했습니다.',
    });
  });

  it('rejects empty user id before calling HTTP patch on changeRole', async () => {
    const patchSpy = vi.fn();
    const service = createUserService(createFakeHttp({ patch: patchSpy }));

    const result = await service.changeRole('', 'manager');
    expect(result).toEqual({
      ok: false,
      errorCode: 'INVALID_ID',
      message: '사용자 ID가 필요합니다.',
    });
    expect(patchSpy).not.toHaveBeenCalled();
  });

  it('validates inviteUser inputs, maps created UserDto, and extracts 409 HttpError messages', async () => {
    const postSpy = vi
      .fn()
      .mockResolvedValueOnce({
        id: 'usr_9',
        name: '최민수',
        email: 'minsu@example.com',
        role: 'manager',
        status: 'invited',
        joined_at: '2026-12-07T00:00:00.000Z',
      } satisfies UserDto)
      .mockRejectedValueOnce(
        new HttpError({
          status: 409,
          statusText: 'Conflict',
          url: '/users',
          body: { code: 'DUPLICATE_EMAIL', message: '이미 등록된 이메일 주소입니다.' },
        }),
      );

    const service = createUserService(createFakeHttp({ post: postSpy }));

    await expect(
      service.inviteUser({ name: '  ', email: 'minsu@example.com', role: 'manager' }),
    ).resolves.toEqual({
      ok: false,
      errorCode: 'INVALID_NAME',
      message: '이름을 입력해 주세요.',
    });
    await expect(
      service.inviteUser({ name: '최민수', email: 'invalid-email', role: 'manager' }),
    ).resolves.toEqual({
      ok: false,
      errorCode: 'INVALID_EMAIL',
      message: '올바른 이메일 주소를 입력해 주세요.',
    });
    expect(postSpy).not.toHaveBeenCalled();

    const created = await service.inviteUser({
      name: ' 최민수 ',
      email: 'MINSU@EXAMPLE.COM',
      role: 'manager',
    });

    expect(postSpy).toHaveBeenCalledWith('/users', {
      name: '최민수',
      email: 'minsu@example.com',
      role: 'manager',
    });
    expect(created).toEqual({
      ok: true,
      data: {
        id: 'usr_9',
        displayName: '최민수',
        email: 'minsu@example.com',
        role: 'manager',
        roleLabel: '매니저',
        status: 'invited',
        isActive: false,
        joinedAtLabel: '2026-12-07',
      },
    });

    const duplicate = await service.inviteUser({
      name: '김서연',
      email: 'seoyeon.kim@example.com',
      role: 'member',
    });
    expect(duplicate).toEqual({
      ok: false,
      errorCode: 'DUPLICATE_EMAIL',
      message: '이미 등록된 이메일 주소입니다.',
    });
  });

  it('updates user status via BFF patch and handles resendInvite errors', async () => {
    const patchSpy = vi.fn().mockResolvedValue({
      id: 'usr_2',
      name: '이도현',
      email: 'dohyun.lee@example.com',
      role: 'manager',
      status: 'suspended',
      joined_at: '2025-04-03T11:20:00.000Z',
    } satisfies UserDto);
    const postSpy = vi.fn().mockResolvedValue({
      id: 'usr_3',
      email: 'jiwoo.park@example.com',
      resentAt: '2026-12-09T00:00:00.000Z',
    });

    const service = createUserService(createFakeHttp({ patch: patchSpy, post: postSpy }));

    await expect(service.updateStatus('', 'suspended')).resolves.toEqual({
      ok: false,
      errorCode: 'INVALID_ID',
      message: '사용자 ID가 필요합니다.',
    });

    const updated = await service.updateStatus('usr_2', 'suspended');
    expect(patchSpy).toHaveBeenCalledWith('/users/usr_2/status', { status: 'suspended' });
    expect(updated).toEqual({
      ok: true,
      data: {
        id: 'usr_2',
        displayName: '이도현',
        email: 'dohyun.lee@example.com',
        role: 'manager',
        roleLabel: '매니저',
        status: 'suspended',
        isActive: false,
        joinedAtLabel: '2025-04-03',
      },
    });

    const resent = await service.resendInvite('usr_3');
    expect(postSpy).toHaveBeenCalledWith('/users/usr_3/resend-invite');
    expect(resent).toEqual({
      ok: true,
      data: {
        id: 'usr_3',
        email: 'jiwoo.park@example.com',
        resentAt: '2026-12-09T00:00:00.000Z',
      },
    });
  });

  it('validates bulkUpdateUsers, maps updated domain rows, and extracts 403 error', async () => {
    const postSpy = vi
      .fn()
      .mockResolvedValueOnce({
        updated: [
          {
            id: 'usr_2',
            name: '이도현',
            email: 'dohyun.lee@example.com',
            role: 'admin',
            status: 'active',
            joined_at: '2025-04-03T11:20:00.000Z',
          },
        ],
        notFoundIds: ['usr_999'],
      })
      .mockRejectedValueOnce(
        new HttpError({
          status: 403,
          statusText: 'Forbidden',
          url: '/users/bulk',
          body: { code: 'FORBIDDEN', message: '이 작업을 수행할 권한이 없습니다.' },
        }),
      );

    const service = createUserService(createFakeHttp({ post: postSpy }));

    await expect(
      service.bulkUpdateUsers({ action: 'role', ids: ['  '], role: 'admin' }),
    ).resolves.toEqual({
      ok: false,
      errorCode: 'INVALID_IDS',
      message: '대상 멤버를 1명 이상 선택해 주세요.',
    });
    expect(postSpy).not.toHaveBeenCalled();

    const okResult = await service.bulkUpdateUsers({
      action: 'role',
      ids: ['usr_2', 'usr_2', 'usr_999'],
      role: 'admin',
    });
    expect(postSpy).toHaveBeenCalledWith('/users/bulk', {
      action: 'role',
      ids: ['usr_2', 'usr_999'],
      role: 'admin',
    });
    expect(okResult).toEqual({
      ok: true,
      data: {
        updated: [
          {
            id: 'usr_2',
            displayName: '이도현',
            email: 'dohyun.lee@example.com',
            role: 'admin',
            roleLabel: '관리자',
            status: 'active',
            isActive: true,
            joinedAtLabel: '2025-04-03',
          },
        ],
        notFoundIds: ['usr_999'],
      },
    });

    const forbidden = await service.bulkUpdateUsers({
      action: 'status',
      ids: ['usr_2'],
      status: 'suspended',
    });
    expect(forbidden).toEqual({
      ok: false,
      errorCode: 'FORBIDDEN',
      message: '이 작업을 수행할 권한이 없습니다.',
    });
  });

  it('parses and serializes /users query params while ignoring invalid or default values', () => {
    expect(parseUserQueryParams({})).toEqual(DEFAULT_USER_QUERY);
    expect(
      parseUserQueryParams({
        role: 'invalid',
        q: '  도현 ',
        page: '-3',
        sort: 'unknown:asc',
      }),
    ).toEqual({
      role: 'all',
      q: '도현',
      page: 1,
      sort: DEFAULT_USER_QUERY.sort,
    });

    const parsed = parseUserQueryParams({
      role: 'manager',
      q: 'kim',
      page: '2',
      sort: 'joinedAtLabel:desc',
    });
    expect(parsed).toEqual({
      role: 'manager',
      q: 'kim',
      page: 2,
      sort: { key: 'joinedAtLabel', direction: 'desc' },
    });
    expect(buildUserQueryString(parsed)).toBe('role=manager&q=kim&page=2&sort=joinedAtLabel%3Adesc');
    expect(buildUserQueryString(DEFAULT_USER_QUERY)).toBe('');
    expect(buildUserQueryString({ ...DEFAULT_USER_QUERY, sort: null })).toBe('sort=none');
  });
});
