import { getServerRequest } from '@/shared/request/server';
import { UserManagementView } from '@/features/user-management/components/UserManagementView';
import { createUserService } from '@/features/user-management/service/user.service';
import { parseUserQueryParams } from '@/features/user-management/service/userQuery';

export interface UserManagementPageProps {
  searchParams?: Record<string, string | string[] | undefined>;
}

/** RSC entry point: fetches initial users on the server with isolated per-request HttpClient. */
export async function UserManagementPage({ searchParams = {} }: UserManagementPageProps) {
  const serverRequest = await getServerRequest();
  const [result, initialQuery] = await Promise.all([
    createUserService(serverRequest).listUsers(),
    Promise.resolve(parseUserQueryParams(searchParams)),
  ]);

  return (
    <UserManagementView
      initialUsers={result.ok ? result.data : []}
      initialError={result.ok ? null : result.message}
      initialQuery={initialQuery}
    />
  );
}
