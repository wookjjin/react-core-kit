import type { HttpClientInterface } from '@repo/headless/http';
import type {
  BulkUpdateUsersDto,
  BulkUpdateUsersInput,
  CreateUserInput,
  ResendInviteResult,
  UserDto,
  UserRole,
  UserStatus,
} from '@/features/user-management/model/user.types';

/** Pure API factory bound to an injected HttpClient (safe on RSC, Client, and tests). */
export function createUserApi(http: HttpClientInterface) {
  return {
    fetchUsers: () => http.get<UserDto[]>('/users'),
    createUser: (input: CreateUserInput) => http.post<UserDto>('/users', input),
    updateUserRole: (id: string, role: UserRole) =>
      http.patch<UserDto>(`/users/${id}/role`, { role }),
    updateUserStatus: (id: string, status: UserStatus) =>
      http.patch<UserDto>(`/users/${id}/status`, { status }),
    resendInvite: (id: string) => http.post<ResendInviteResult>(`/users/${id}/resend-invite`),
    bulkUpdateUsers: (input: BulkUpdateUsersInput) =>
      http.post<BulkUpdateUsersDto>('/users/bulk', input),
  };
}
