import { UserManagementPage } from '@/features/user-management';

export const dynamic = 'force-dynamic';

export default async function UsersRoutePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolvedSearchParams = await searchParams;
  return <UserManagementPage searchParams={resolvedSearchParams} />;
}
