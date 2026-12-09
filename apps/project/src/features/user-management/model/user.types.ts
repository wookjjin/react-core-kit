export type UserRole = 'admin' | 'manager' | 'member';
export type UserStatus = 'active' | 'invited' | 'suspended';
export type UserRoleFilter = 'all' | UserRole;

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

export interface ResendInviteResult {
  id: string;
  email: string;
  resentAt: string;
}

export type ServiceActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; errorCode: string; message: string };
