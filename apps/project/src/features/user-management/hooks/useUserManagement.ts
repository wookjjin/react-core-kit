'use client';

import { startTransition, useCallback, useMemo, useOptimistic, useState } from 'react';
import { clientRequest } from '@/shared/request/client';
import type {
  BulkUpdateUsersResult,
  CreateUserInput,
  User,
  UserRole,
  UserRoleFilter,
  UserStatus,
} from '@/features/user-management/model/user.types';
import { createUserService, filterUsersByRole } from '@/features/user-management/service/user.service';

const ROLE_LABELS: Record<UserRole, string> = {
  admin: '관리자',
  manager: '매니저',
  member: '일반 멤버',
};

type OptimisticUserAction =
  | { type: 'role'; ids: ReadonlyArray<string>; role: UserRole }
  | { type: 'status'; ids: ReadonlyArray<string>; status: UserStatus };

function applyOptimisticAction(
  currentUsers: User[],
  action: OptimisticUserAction,
): User[] {
  const targetIds = new Set(action.ids);
  if (action.type === 'role') {
    return currentUsers.map((user) =>
      targetIds.has(user.id)
        ? { ...user, role: action.role, roleLabel: ROLE_LABELS[action.role] }
        : user,
    );
  }
  return currentUsers.map((user) =>
    targetIds.has(user.id)
      ? { ...user, status: action.status, isActive: action.status === 'active' }
      : user,
  );
}

/**
 * Manages workspace members with React 19 `useOptimistic` row/bulk mutations
 * (automatic transition rollback on API failure) and per-row pending tracking.
 */
export function useUserManagement(
  initialUsers: User[],
  initialRoleFilter: UserRoleFilter = 'all',
) {
  const [users, setUsers] = useState<User[]>(initialUsers);
  const [optimisticUsers, addOptimisticAction] = useOptimistic(users, applyOptimisticAction);
  const [roleFilter, setRoleFilter] = useState<UserRoleFilter>(initialRoleFilter);
  const [pendingIds, setPendingIds] = useState<Set<string>>(() => new Set());
  const [bulkUpdating, setBulkUpdating] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inviteError, setInviteError] = useState<string | null>(null);

  const service = useMemo(() => createUserService(clientRequest), []);

  const filteredUsers = useMemo(
    () => filterUsersByRole(optimisticUsers, roleFilter),
    [optimisticUsers, roleFilter],
  );

  const updatingId = useMemo(() => {
    const first = pendingIds.values().next();
    return first.done ? null : first.value;
  }, [pendingIds]);

  const markPending = useCallback((ids: ReadonlyArray<string>) => {
    setPendingIds((prev) => {
      const next = new Set(prev);
      for (const id of ids) next.add(id);
      return next;
    });
  }, []);

  const unmarkPending = useCallback((ids: ReadonlyArray<string>) => {
    setPendingIds((prev) => {
      const next = new Set(prev);
      for (const id of ids) next.delete(id);
      return next;
    });
  }, []);

  const changeRole = useCallback(
    (userId: string, nextRole: UserRole): Promise<boolean> => {
      setError(null);
      markPending([userId]);

      return new Promise<boolean>((resolve) => {
        startTransition(async () => {
          addOptimisticAction({ type: 'role', ids: [userId], role: nextRole });
          const result = await service.changeRole(userId, nextRole);
          unmarkPending([userId]);

          if (!result.ok) {
            setError(result.message);
            resolve(false);
            return;
          }

          setUsers((prev) => prev.map((user) => (user.id === userId ? result.data : user)));
          resolve(true);
        });
      });
    },
    [addOptimisticAction, markPending, service, unmarkPending],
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
    (userId: string, nextStatus: UserStatus): Promise<boolean> => {
      setError(null);
      markPending([userId]);

      return new Promise<boolean>((resolve) => {
        startTransition(async () => {
          addOptimisticAction({ type: 'status', ids: [userId], status: nextStatus });
          const result = await service.updateStatus(userId, nextStatus);
          unmarkPending([userId]);

          if (!result.ok) {
            setError(result.message);
            resolve(false);
            return;
          }

          setUsers((prev) => prev.map((user) => (user.id === userId ? result.data : user)));
          resolve(true);
        });
      });
    },
    [addOptimisticAction, markPending, service, unmarkPending],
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
      markPending([userId]);
      const result = await service.resendInvite(userId);
      unmarkPending([userId]);

      if (!result.ok) {
        setError(result.message);
        return false;
      }

      return true;
    },
    [markPending, service, unmarkPending],
  );

  const bulkUpdateRole = useCallback(
    (ids: ReadonlyArray<string>, role: UserRole): Promise<BulkUpdateUsersResult | null> => {
      const targetIds = Array.from(new Set(ids));
      setError(null);
      setBulkUpdating(true);
      markPending(targetIds);

      return new Promise<BulkUpdateUsersResult | null>((resolve) => {
        startTransition(async () => {
          addOptimisticAction({ type: 'role', ids: targetIds, role });
          const result = await service.bulkUpdateUsers({
            action: 'role',
            ids: targetIds,
            role,
          });
          unmarkPending(targetIds);
          setBulkUpdating(false);

          if (!result.ok) {
            setError(result.message);
            resolve(null);
            return;
          }

          const updatedMap = new Map(result.data.updated.map((user) => [user.id, user]));
          setUsers((prev) => prev.map((user) => updatedMap.get(user.id) ?? user));
          resolve(result.data);
        });
      });
    },
    [addOptimisticAction, markPending, service, unmarkPending],
  );

  const bulkUpdateStatus = useCallback(
    (ids: ReadonlyArray<string>, status: UserStatus): Promise<BulkUpdateUsersResult | null> => {
      const targetIds = Array.from(new Set(ids));
      setError(null);
      setBulkUpdating(true);
      markPending(targetIds);

      return new Promise<BulkUpdateUsersResult | null>((resolve) => {
        startTransition(async () => {
          addOptimisticAction({ type: 'status', ids: targetIds, status });
          const result = await service.bulkUpdateUsers({
            action: 'status',
            ids: targetIds,
            status,
          });
          unmarkPending(targetIds);
          setBulkUpdating(false);

          if (!result.ok) {
            setError(result.message);
            resolve(null);
            return;
          }

          const updatedMap = new Map(result.data.updated.map((user) => [user.id, user]));
          setUsers((prev) => prev.map((user) => updatedMap.get(user.id) ?? user));
          resolve(result.data);
        });
      });
    },
    [addOptimisticAction, markPending, service, unmarkPending],
  );

  return {
    users: filteredUsers,
    totalCount: optimisticUsers.length,
    roleFilter,
    setRoleFilter,
    pendingIds,
    updatingId,
    bulkUpdating,
    inviting,
    error,
    inviteError,
    clearInviteError,
    changeRole,
    inviteUser,
    suspendUser,
    activateUser,
    resendInvite,
    bulkUpdateRole,
    bulkUpdateStatus,
  };
}
