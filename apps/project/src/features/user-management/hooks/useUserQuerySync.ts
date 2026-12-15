'use client';

import { useEffect, useMemo } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type { UserQueryState } from '@/features/user-management/model/user.types';
import { buildUserQueryString } from '@/features/user-management/service/userQuery';

/** Synchronizes normalized /users query state with browser URL via Next.js router.replace. */
export function useUserQuerySync(query: UserQueryState) {
  const router = useRouter();
  const pathname = usePathname();

  const syncedQueryString = useMemo(
    () =>
      buildUserQueryString({
        role: query.role,
        q: query.q,
        page: query.page,
        sort: query.sort,
      }),
    [query.page, query.q, query.role, query.sort],
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const currentSearch = window.location.search.replace(/^\?/, '');
    if (currentSearch === syncedQueryString) return;
    const targetUrl = syncedQueryString ? `${pathname}?${syncedQueryString}` : pathname;
    router.replace(targetUrl, { scroll: false });
  }, [pathname, router, syncedQueryString]);
}
