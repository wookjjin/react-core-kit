import {
  DEFAULT_USER_QUERY,
  DEFAULT_USER_SORT,
  type UserQueryState,
  type UserRoleFilter,
  type UserSortKey,
  type UserSortParam,
} from '@/features/user-management/model/user.types';

export { DEFAULT_USER_QUERY, DEFAULT_USER_SORT };

const VALID_ROLE_FILTERS = new Set<UserRoleFilter>(['all', 'admin', 'manager', 'member']);
const VALID_SORT_KEYS = new Set<UserSortKey>(['displayName', 'status', 'role', 'joinedAtLabel']);
const MAX_SEARCH_LENGTH = 100;

function pickFirst(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

function parseSortParam(rawSort: string | undefined): UserSortParam | null {
  if (!rawSort) {
    return DEFAULT_USER_SORT;
  }
  if (rawSort === 'none') {
    return null;
  }
  const [rawKey, rawDirection] = rawSort.split(':');
  if (
    rawKey &&
    VALID_SORT_KEYS.has(rawKey as UserSortKey) &&
    (rawDirection === 'asc' || rawDirection === 'desc')
  ) {
    return {
      key: rawKey as UserSortKey,
      direction: rawDirection,
    };
  }
  return DEFAULT_USER_SORT;
}

/** Parses Next.js searchParams into normalized, bounds-safe user list query state. */
export function parseUserQueryParams(
  raw: Record<string, string | string[] | undefined>,
): UserQueryState {
  const rawRole = pickFirst(raw.role);
  const role: UserRoleFilter =
    rawRole && VALID_ROLE_FILTERS.has(rawRole as UserRoleFilter)
      ? (rawRole as UserRoleFilter)
      : 'all';

  const rawQuery = pickFirst(raw.q) ?? '';
  const q = rawQuery.trim().slice(0, MAX_SEARCH_LENGTH);

  const rawPage = pickFirst(raw.page);
  const parsedPage = rawPage ? Number.parseInt(rawPage, 10) : 1;
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

  const sort = parseSortParam(pickFirst(raw.sort));

  return {
    role,
    q,
    page,
    sort,
  };
}

/** Serializes normalized user query state into URL query string, omitting default values. */
export function buildUserQueryString(query: UserQueryState): string {
  const params = new URLSearchParams();

  if (query.role !== 'all') {
    params.set('role', query.role);
  }

  const trimmedQuery = query.q.trim().slice(0, MAX_SEARCH_LENGTH);
  if (trimmedQuery) {
    params.set('q', trimmedQuery);
  }

  if (query.page > 1) {
    params.set('page', String(Math.floor(query.page)));
  }

  if (query.sort === null) {
    params.set('sort', 'none');
  } else if (
    query.sort.key !== DEFAULT_USER_SORT.key ||
    query.sort.direction !== DEFAULT_USER_SORT.direction
  ) {
    params.set('sort', `${query.sort.key}:${query.sort.direction}`);
  }

  return params.toString();
}
