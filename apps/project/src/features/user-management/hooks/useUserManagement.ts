'use client';

import { useCallback, useMemo, useState } from 'react';
import { clientRequest } from '@/shared/request/client';
import type { CreateUserInput, User, UserRole, UserRoleFilter, UserStatus } from '@/features/user-management/model/user.types';
import { createUserService, filterUsersByRole } from '@/features/user-management/service/user.service';

export function useUserManagement(initialUsers: User[]) {
  const [users, setUsers] = useState<User[]>(initialUsers);
  const [roleFilter, setRoleFilter] = useState<UserRoleFilter>('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [inviting, setInviting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inviteError, setInviteError] = useState<string | null>(null);

  const service = useMemo(() => createUserService(clientRequest), []);

  const filteredUsers = useMemo(
    () => filterUsersByRole(users, roleFilter),
    [roleFilter, users],
  );

  const changeRole = useCallback(
    async (userId: string, nextRole: UserRole): Promise<boolean> => {
      setError(null);
      setUpdatingId(userId);
      const result = await service.changeRole(userId, nextRole);
      setUpdatingId(null);

      if (!result.ok) {
        setError(result.message);
        return false;
      }

      setUsers((prev) => prev.map((user) => (user.id === userId ? result.data : user)));
      return true;
    },
    [service],
  );

  const clearInviteError = useCallback(() => {
    setInviteError(null);
  }, []);

  const inviteUser = useCallback(
    async (input: CreateUserInput): Promise<boolean> => {
      setInviteError(null);
      setInviting(true);
      const result = await service.inviteUser(input);
      setInviting(false);

      if (!result.ok) {
        setInviteError(result.message);
        return false;
      }

      setUsers((prev) => [...prev, result.data]);
      return true;
    },
    [service],
  );

  const updateUserStatus = useCallback(
    async (userId: string, nextStatus: UserStatus): Promise<boolean> => {
      setError(null);
      setUpdatingId(userId);
      const result = await service.updateStatus(userId, nextStatus);
      setUpdatingId(null);

      if (!result.ok) {
        setError(result.message);
        return false;
      }

      setUsers((prev) => prev.map((user) => (user.id === userId ? result.data : user)));
      return true;
    },
    [service],
  );

  const suspendUser = useCallback(
    (userId: string): Promise<boolean> => updateUserStatus(userId, 'suspended'),
    [updateUserStatus],
  );

  const activateUser = useCallback(
    (userId: string): Promise<boolean> => updateUserStatus(userId, 'active'),
    [updateUserStatus],
  );

  const resendInvite = useCallback(
    async (userId: string): Promise<boolean> => {
      setError(null);
      setUpdatingId(userId);
      const result = await service.resendInvite(userId);
      setUpdatingId(null);

      if (!result.ok) {
        setError(result.message);
        return false;
      }

      return true;
    },
    [service],
  );

  return {
    users: filteredUsers,
    totalCount: users.length,
    roleFilter,
    setRoleFilter,
    updatingId,
    inviting,
    error,
    inviteError,
    clearInviteError,
    changeRole,
    inviteUser,
    suspendUser,
    activateUser,
    resendInvite,
  };
}
