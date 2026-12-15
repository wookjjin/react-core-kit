import { HttpError, type HttpClientInterface } from '@repo/headless/http';
import { formatDate } from '@/shared/lib';
import { createUserApi } from '@/features/user-management/api/user.api';
import type {
  BulkUpdateUsersInput,
  BulkUpdateUsersResult,
  CreateUserInput,
  ResendInviteResult,
  ServiceActionResult,
  User,
  UserDto,
  UserRole,
  UserRoleFilter,
  UserStatus,
} from '@/features/user-management/model/user.types';

const ROLE_LABELS: Record<UserRole, string> = {
  admin: '관리자',
  manager: '매니저',
  member: '일반 멤버',
};

const VALID_ROLES = new Set<UserRole>(['admin', 'manager', 'member']);
const VALID_STATUSES = new Set<UserStatus>(['active', 'invited', 'suspended']);
const MAX_USER_NAME_LENGTH = 80;
const MAX_EMAIL_LENGTH = 254;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function extractHttpError(
  error: unknown,
  fallbackMessage: string,
): { errorCode: string; message: string } {
  if (error instanceof HttpError) {
    const body = error.body as { code?: unknown; message?: unknown } | undefined;
    return {
      errorCode: typeof body?.code === 'string' && body.code ? body.code : `HTTP_${error.status}`,
      message:
        typeof body?.message === 'string' && body.message ? body.message : fallbackMessage,
    };
  }
  return {
    errorCode: 'NETWORK_ERROR',
    message: error instanceof Error && error.message ? error.message : fallbackMessage,
  };
}

export function toUserDomain(dto: UserDto): User {
  const role: UserRole = dto.role && VALID_ROLES.has(dto.role) ? dto.role : 'member';
  const status: UserStatus =
    dto.status && VALID_STATUSES.has(dto.status) ? dto.status : 'invited';
  return {
    id: dto.id ?? '',
    displayName: (dto.name ?? '-').trim() || '-',
    email: (dto.email ?? '').trim().toLowerCase(),
    role,
    roleLabel: ROLE_LABELS[role],
    status,
    isActive: status === 'active',
    joinedAtLabel: dto.joined_at ? formatDate(dto.joined_at) : '-',
  };
}

export function filterUsersByRole(users: ReadonlyArray<User>, roleFilter: UserRoleFilter): User[] {
  if (roleFilter === 'all') {
    return [...users];
  }
  return users.filter((user) => user.role === roleFilter);
}

/** Pure domain service: absorbs HTTP errors, validates inputs, and maps DTOs to domain models. */
export function createUserService(http: HttpClientInterface) {
  const api = createUserApi(http);

  return {
    async listUsers(): Promise<ServiceActionResult<User[]>> {
      try {
        const dtos = await api.fetchUsers();
        const users = Array.isArray(dtos) ? dtos.map(toUserDomain) : [];
        return { ok: true, data: users };
      } catch (error) {
        return {
          ok: false,
          ...extractHttpError(error, '초기 사용자 목록을 불러오지 못했습니다.'),
        };
      }
    },

    async inviteUser(input: CreateUserInput): Promise<ServiceActionResult<User>> {
      const trimmedName = input.name.trim();
      const normalizedEmail = input.email.trim().toLowerCase();

      if (!trimmedName) {
        return { ok: false, errorCode: 'INVALID_NAME', message: '이름을 입력해 주세요.' };
      }
      if (trimmedName.length > MAX_USER_NAME_LENGTH) {
        return {
          ok: false,
          errorCode: 'INVALID_NAME',
          message: `이름은 ${MAX_USER_NAME_LENGTH}자 이하로 입력해 주세요.`,
        };
      }
      if (
        !normalizedEmail ||
        normalizedEmail.length > MAX_EMAIL_LENGTH ||
        !EMAIL_PATTERN.test(normalizedEmail)
      ) {
        return {
          ok: false,
          errorCode: 'INVALID_EMAIL',
          message: '올바른 이메일 주소를 입력해 주세요.',
        };
      }
      if (!VALID_ROLES.has(input.role)) {
        return {
          ok: false,
          errorCode: 'INVALID_ROLE',
          message: `허용되지 않은 역할입니다: ${String(input.role)}`,
        };
      }

      try {
        const created = await api.createUser({
          name: trimmedName,
          email: normalizedEmail,
          role: input.role,
        });
        return { ok: true, data: toUserDomain(created) };
      } catch (error) {
        return {
          ok: false,
          ...extractHttpError(error, '멤버 초대에 실패했습니다.'),
        };
      }
    },

    async changeRole(id: string, nextRole: UserRole): Promise<ServiceActionResult<User>> {
      if (!id) {
        return { ok: false, errorCode: 'INVALID_ID', message: '사용자 ID가 필요합니다.' };
      }
      if (!VALID_ROLES.has(nextRole)) {
        return {
          ok: false,
          errorCode: 'INVALID_ROLE',
          message: `허용되지 않은 역할입니다: ${String(nextRole)}`,
        };
      }

      try {
        const updated = await api.updateUserRole(id, nextRole);
        return { ok: true, data: toUserDomain(updated) };
      } catch (error) {
        return {
          ok: false,
          ...extractHttpError(error, '역할 변경에 실패했습니다.'),
        };
      }
    },

    async updateStatus(id: string, nextStatus: UserStatus): Promise<ServiceActionResult<User>> {
      if (!id) {
        return { ok: false, errorCode: 'INVALID_ID', message: '사용자 ID가 필요합니다.' };
      }
      if (!VALID_STATUSES.has(nextStatus)) {
        return {
          ok: false,
          errorCode: 'INVALID_STATUS',
          message: `허용되지 않은 상태입니다: ${String(nextStatus)}`,
        };
      }

      try {
        const updated = await api.updateUserStatus(id, nextStatus);
        return { ok: true, data: toUserDomain(updated) };
      } catch (error) {
        return {
          ok: false,
          ...extractHttpError(error, '계정 상태 변경에 실패했습니다.'),
        };
      }
    },

    async resendInvite(id: string): Promise<ServiceActionResult<ResendInviteResult>> {
      if (!id) {
        return { ok: false, errorCode: 'INVALID_ID', message: '사용자 ID가 필요합니다.' };
      }

      try {
        const result = await api.resendInvite(id);
        return { ok: true, data: result };
      } catch (error) {
        return {
          ok: false,
          ...extractHttpError(error, '초대 메일 재전송에 실패했습니다.'),
        };
      }
    },

    async bulkUpdateUsers(
      input: BulkUpdateUsersInput,
    ): Promise<ServiceActionResult<BulkUpdateUsersResult>> {
      const normalizedIds = Array.from(
        new Set(input.ids.map((id) => id.trim()).filter((id) => id.length > 0)),
      );
      if (normalizedIds.length === 0) {
        return {
          ok: false,
          errorCode: 'INVALID_IDS',
          message: '대상 멤버를 1명 이상 선택해 주세요.',
        };
      }

      if (input.action === 'role' && !VALID_ROLES.has(input.role)) {
        return {
          ok: false,
          errorCode: 'INVALID_ROLE',
          message: `허용되지 않은 역할입니다: ${String(input.role)}`,
        };
      }

      if (input.action === 'status' && !VALID_STATUSES.has(input.status)) {
        return {
          ok: false,
          errorCode: 'INVALID_STATUS',
          message: `허용되지 않은 상태입니다: ${String(input.status)}`,
        };
      }

      const payload: BulkUpdateUsersInput =
        input.action === 'role'
          ? { action: 'role', ids: normalizedIds, role: input.role }
          : { action: 'status', ids: normalizedIds, status: input.status };

      try {
        const result = await api.bulkUpdateUsers(payload);
        return {
          ok: true,
          data: {
            updated: Array.isArray(result.updated) ? result.updated.map(toUserDomain) : [],
            notFoundIds: Array.isArray(result.notFoundIds) ? result.notFoundIds : [],
          },
        };
      } catch (error) {
        return {
          ok: false,
          ...extractHttpError(error, '선택한 멤버 일괄 변경에 실패했습니다.'),
        };
      }
    },
  };
}
