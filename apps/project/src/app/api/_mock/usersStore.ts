export interface MockUserRecord {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'manager' | 'member';
  status: 'active' | 'invited' | 'suspended';
  joined_at: string;
}

export const INITIAL_MOCK_USERS: ReadonlyArray<MockUserRecord> = [
  {
    id: 'usr_1',
    name: '김서연',
    email: 'seoyeon.kim@example.com',
    role: 'admin',
    status: 'active',
    joined_at: '2025-02-14T09:00:00.000Z',
  },
  {
    id: 'usr_2',
    name: '이도현',
    email: 'dohyun.lee@example.com',
    role: 'manager',
    status: 'active',
    joined_at: '2025-04-03T11:20:00.000Z',
  },
  {
    id: 'usr_3',
    name: '박지우',
    email: 'jiwoo.park@example.com',
    role: 'member',
    status: 'invited',
    joined_at: '2025-07-19T14:45:00.000Z',
  },
];

const STORE_KEY = '__coreConsoleMockUsersStore' as const;

interface MockUsersStoreState {
  users: MockUserRecord[];
  nextId: number;
}

const globalStoreHost = globalThis as typeof globalThis & {
  [STORE_KEY]?: MockUsersStoreState;
};

function getStore(): MockUsersStoreState {
  if (!globalStoreHost[STORE_KEY]) {
    globalStoreHost[STORE_KEY] = {
      users: INITIAL_MOCK_USERS.map((user) => ({ ...user })),
      nextId: INITIAL_MOCK_USERS.length + 1,
    };
  }
  return globalStoreHost[STORE_KEY];
}

export function listMockUsers(): MockUserRecord[] {
  return getStore().users.map((user) => ({ ...user }));
}

export function findMockUserById(id: string): MockUserRecord | null {
  const target = getStore().users.find((user) => user.id === id);
  return target ? { ...target } : null;
}

export function findMockUserByEmail(email: string): MockUserRecord | null {
  const normalized = email.trim().toLowerCase();
  const target = getStore().users.find((user) => user.email.toLowerCase() === normalized);
  return target ? { ...target } : null;
}

export function updateMockUserRole(
  id: string,
  role: MockUserRecord['role'],
): MockUserRecord | null {
  const target = getStore().users.find((user) => user.id === id);
  if (!target) {
    return null;
  }
  target.role = role;
  return { ...target };
}

export function updateMockUserStatus(
  id: string,
  status: MockUserRecord['status'],
): MockUserRecord | null {
  const target = getStore().users.find((user) => user.id === id);
  if (!target) {
    return null;
  }
  target.status = status;
  return { ...target };
}

export function createMockUser(params: {
  name: string;
  email: string;
  role: MockUserRecord['role'];
}): MockUserRecord {
  const store = getStore();
  const nextUser: MockUserRecord = {
    id: `usr_${store.nextId++}`,
    name: params.name,
    email: params.email,
    role: params.role,
    status: 'invited',
    joined_at: new Date().toISOString(),
  };
  store.users.push(nextUser);
  return { ...nextUser };
}

export function bulkUpdateMockUsers(params: {
  ids: ReadonlyArray<string>;
  role?: MockUserRecord['role'];
  status?: MockUserRecord['status'];
}): { updated: MockUserRecord[]; notFoundIds: string[] } {
  const uniqueIds = Array.from(new Set(params.ids));
  const updated: MockUserRecord[] = [];
  const notFoundIds: string[] = [];

  for (const id of uniqueIds) {
    const target = getStore().users.find((user) => user.id === id);
    if (!target) {
      notFoundIds.push(id);
      continue;
    }
    if (params.role !== undefined) {
      target.role = params.role;
    }
    if (params.status !== undefined) {
      target.status = params.status;
    }
    updated.push({ ...target });
  }

  return { updated, notFoundIds };
}
