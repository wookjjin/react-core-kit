import { getServerRequest } from '@/shared/request/server';
import { UserManagementView } from '@/features/user-management/components/UserManagementView';
import { createUserService } from '@/features/user-management/service/user.service';

/** RSC entry point: fetches initial users on the server with isolated per-request HttpClient. */
export async function UserManagementPage() {
  const serverRequest = await getServerRequest();
  const result = await createUserService(serverRequest).listUsers();

  return (
    <UserManagementView
      initialUsers={result.ok ? result.data : []}
      initialError={result.ok ? null : result.message}
    />
  );
}
