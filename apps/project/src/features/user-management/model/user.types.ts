export type UserRole = 'admin' | 'manager' | 'member';
export type UserStatus = 'active' | 'invited' | 'suspended';
export type UserRoleFilter = 'all' | UserRole;
export type UserSortKey = 'displayName' | 'status' | 'role' | 'joinedAtLabel';

export interface UserSortParam {
  key: UserSortKey;
  direction: 'asc' | 'desc';
}

export interface UserQueryState {
  role: UserRoleFilter;
  q: string;
  page: number;
  sort: UserSortParam | null;
}

export const DEFAULT_USER_SORT: UserSortParam = {
  key: 'displayName',
  direction: 'asc',
};

export const DEFAULT_USER_QUERY: UserQueryState = {
  role: 'all',
  q: '',
  page: 1,
  sort: DEFAULT_USER_SORT,
};

export interface UserDto {
  id: string;
  name?: string;
  email?: string;
  role?: UserRole;
  status?: UserStatus;
  joined_at?: string;
}

export interface User {
  id: string;
  displayName: string;
  email: string;
  role: UserRole;
  roleLabel: string;
  status: UserStatus;
  isActive: boolean;
  joinedAtLabel: string;
}

export interface CreateUserInput {
  name: string;
  email: string;
  role: UserRole;
}

export type BulkUpdateUsersInput =
  | { action: 'role'; ids: string[]; role: UserRole }
  | { action: 'status'; ids: string[]; status: UserStatus };

export interface BulkUpdateUsersDto {
  updated: UserDto[];
  notFoundIds: string[];
}

export interface BulkUpdateUsersResult {
  updated: User[];
  notFoundIds: string[];
}

export interface ResendInviteResult {
  id: string;
  email: string;
  resentAt: string;
}

export type ServiceActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; errorCode: string; message: string };
