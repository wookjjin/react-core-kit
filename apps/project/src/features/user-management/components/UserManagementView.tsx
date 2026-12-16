'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Accordion,
  Alert,
  AlertDialog,
  Avatar,
  Badge,
  Button,
  Checkbox,
  CopyButton,
  Dialog,
  Drawer,
  DropdownMenu,
  EmptyState,
  Field,
  Input,
  Pagination,
  Popover,
  Progress,
  RadioGroup,
  SearchInput,
  Select,
  Separator,
  Switch,
  Table,
  Tag,
  Textarea,
  Tooltip,
  useToast,
  type BadgeVariant,
  type CoreRadioOption,
  type CoreTableColumn,
  type TableSortState,
} from '@repo/core/ui';
import { ProjectPanel, ProjectPillSelect, useConsoleSession } from '@/shared/ui';
import { useUserManagement } from '@/features/user-management/hooks/useUserManagement';
import { useUserQuerySync } from '@/features/user-management/hooks/useUserQuerySync';
import {
  DEFAULT_USER_QUERY,
  type User,
  type UserQueryState,
  type UserRole,
  type UserRoleFilter,
  type UserSortKey,
  type UserSortParam,
  type UserStatus,
} from '@/features/user-management/model/user.types';
import styles from './UserManagementView.module.css';

const ROLE_FILTER_OPTIONS: ReadonlyArray<{ value: UserRoleFilter; label: string }> = [
  { value: 'all', label: '전체' },
  { value: 'admin', label: '관리자' },
  { value: 'manager', label: '매니저' },
  { value: 'member', label: '일반 멤버' },
];

const ROLE_EDIT_OPTIONS: ReadonlyArray<{ value: UserRole; label: string }> = [
  { value: 'admin', label: '관리자' },
  { value: 'manager', label: '매니저' },
  { value: 'member', label: '일반 멤버' },
];

const INVITE_ROLE_RADIO_OPTIONS: ReadonlyArray<CoreRadioOption<UserRole>> = [
  { value: 'member', label: '일반 멤버', description: '할당된 프로젝트 조회 및 참여' },
  { value: 'manager', label: '매니저', description: '팀 멤버 초대 및 권한 변경 가능' },
  { value: 'admin', label: '관리자', description: '결제·멤버·워크스페이스 설정 전체 제어' },
];

const STATUS_BADGE_MAP: Record<
  UserStatus,
  { label: string; variant: BadgeVariant; tooltip: string }
> = {
  active: { label: '활성', variant: 'success', tooltip: '워크스페이스에 정상 접근 중인 멤버입니다.' },
  invited: { label: '초대됨', variant: 'warning', tooltip: '초대 메일 수락을 기다리고 있습니다.' },
  suspended: { label: '정지', variant: 'danger', tooltip: '관리자에 의해 접근이 일시 중지되었습니다.' },
};

const PAGE_SIZE = 5;
const WORKSPACE_SEAT_LIMIT = 20;
const TOGGLEABLE_COLUMNS: ReadonlyArray<{ id: UserSortKey; label: string }> = [
  { id: 'status', label: '상태' },
  { id: 'role', label: '권한' },
  { id: 'joinedAtLabel', label: '가입일' },
];
const VALID_SORT_KEYS = new Set<UserSortKey>(['displayName', 'status', 'role', 'joinedAtLabel']);

interface InviteFieldErrors {
  name?: string;
  email?: string;
  policy?: string;
}

export interface UserManagementViewProps {
  initialUsers: User[];
  initialError?: string | null;
  initialQuery?: UserQueryState;
}

export function UserManagementView({
  initialUsers,
  initialError = null,
  initialQuery = DEFAULT_USER_QUERY,
}: UserManagementViewProps) {
  const { canManageUsers } = useConsoleSession();

  const {
    users,
    totalCount,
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
  } = useUserManagement(initialUsers, initialQuery.role);

  const { toast } = useToast();

  const [currentPage, setCurrentPage] = useState(initialQuery.page);
  const [searchQuery, setSearchQuery] = useState(initialQuery.q);
  const [debouncedSearch, setDebouncedSearch] = useState(initialQuery.q);
  const [sortState, setSortState] = useState<UserSortParam | null>(initialQuery.sort);
  const [selectedRowIds, setSelectedRowIds] = useState<string[]>([]);
  const [hiddenColumnIds, setHiddenColumnIds] = useState<string[]>([]);
  const [bulkSuspendOpen, setBulkSuspendOpen] = useState(false);
  const [detailUserId, setDetailUserId] = useState<string | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<User | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<UserRole>('member');
  const [inviteNote, setInviteNote] = useState('');
  const [sendWelcomeEmail, setSendWelcomeEmail] = useState(true);
  const [agreedPolicy, setAgreedPolicy] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<InviteFieldErrors>({});

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const resetInviteForm = () => {
    setInviteName('');
    setInviteEmail('');
    setInviteRole('member');
    setInviteNote('');
    setSendWelcomeEmail(true);
    setAgreedPolicy(false);
    setFieldErrors({});
    clearInviteError();
  };

  const handleInviteOpenChange = (nextOpen: boolean) => {
    setInviteOpen(nextOpen);
    if (!nextOpen) {
      resetInviteForm();
    }
  };

  const handleInviteSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: InviteFieldErrors = {};
    if (!inviteName.trim()) {
      nextErrors.name = '이름을 입력해 주세요.';
    }
    if (!inviteEmail.trim().includes('@')) {
      nextErrors.email = '올바른 이메일 주소를 입력해 주세요.';
    }
    if (!agreedPolicy) {
      nextErrors.policy = '초대 권한 및 보안 정책에 동의해 주세요.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    const invitedName = inviteName.trim();
    const ok = await inviteUser({
      name: inviteName,
      email: inviteEmail,
      role: inviteRole,
    });
    if (ok) {
      handleInviteOpenChange(false);
      toast({
        variant: 'success',
        title: '멤버 초대를 보냈습니다.',
        description: `${invitedName}님에게 초대를 발송했습니다.`,
      });
    }
  };

  const columns = useMemo<CoreTableColumn<User>[]>(
    () => [
      {
        id: 'displayName',
        header: '이름',
        sortable: true,
        accessor: (row) => row.displayName,
        cell: (row) => (
          <div className={styles.userIdentity}>
            <Avatar name={row.displayName} size="sm" />
            <div className={styles.userMeta}>
              <button
                type="button"
                className={styles.userNameBtn}
                onClick={() => setDetailUserId(row.id)}
              >
                {row.displayName}
              </button>
              <span className={styles.userEmail}>{row.email}</span>
            </div>
          </div>
        ),
      },
      {
        id: 'status',
        header: '상태',
        sortable: true,
        accessor: (row) => row.status,
        cell: (row) => {
          const badge = STATUS_BADGE_MAP[row.status];
          return (
            <Tooltip content={badge.tooltip}>
              <Badge variant={badge.variant} tabIndex={0}>
                {badge.label}
              </Badge>
            </Tooltip>
          );
        },
      },
      {
        id: 'role',
        header: '권한',
        sortable: true,
        accessor: (row) => row.role,
        cell: (row) => (
          <Select<UserRole>
            options={ROLE_EDIT_OPTIONS}
            value={row.role}
            disabled={!canManageUsers || pendingIds.has(row.id)}
            ariaLabel={`${row.displayName} 권한`}
            onValueChange={(nextRole) => {
              void changeRole(row.id, nextRole).then((ok) => {
                if (ok) {
                  const roleLabel =
                    ROLE_EDIT_OPTIONS.find((opt) => opt.value === nextRole)?.label ?? nextRole;
                  toast({
                    variant: 'success',
                    title: '권한이 변경되었습니다.',
                    description: `${row.displayName}님의 권한이 ${roleLabel}(으)로 변경되었습니다.`,
                  });
                }
              });
            }}
          />
        ),
      },
      {
        id: 'joinedAtLabel',
        header: '가입일',
        sortable: true,
        numeric: true,
        accessor: (row) => row.joinedAtLabel,
        cell: (row) => row.joinedAtLabel,
      },
      {
        id: 'actions',
        header: '작업',
        numeric: true,
        cell: (row) => (
          <DropdownMenu
            align="end"
            ariaLabel={`${row.displayName} 작업`}
            items={[
              {
                id: 'view-details',
                label: '상세 정보 보기',
                onSelect: () => setDetailUserId(row.id),
              },
              {
                id: 'copy-email',
                label: '이메일 복사',
                onSelect: () => {
                  if (typeof navigator !== 'undefined' && navigator.clipboard) {
                    void navigator.clipboard.writeText(row.email).catch(() => undefined);
                  }
                  toast({
                    variant: 'info',
                    title: '이메일을 복사했습니다.',
                    description: row.email,
                  });
                },
              },
              {
                id: 'resend-invite',
                label: '초대 메일 재전송',
                separatorBefore: true,
                disabled: !canManageUsers || row.status !== 'invited' || pendingIds.has(row.id),
                onSelect: () => {
                  void resendInvite(row.id).then((ok) => {
                    if (ok) {
                      toast({
                        variant: 'info',
                        title: '초대 메일을 재전송했습니다.',
                        description: `${row.email}로 안내 메일을 다시 보냈습니다.`,
                      });
                    }
                  });
                },
              },
              row.status === 'suspended'
                ? {
                    id: 'activate-user',
                    label: '계정 다시 활성화',
                    separatorBefore: true,
                    disabled: !canManageUsers || pendingIds.has(row.id),
                    onSelect: () => {
                      void activateUser(row.id).then((ok) => {
                        if (ok) {
                          toast({
                            variant: 'success',
                            title: '멤버 계정을 다시 활성화했습니다.',
                            description: `${row.displayName} (${row.email}) 계정이 활성 상태로 복구되었습니다.`,
                          });
                        }
                      });
                    },
                  }
                : {
                    id: 'suspend-user',
                    label: '계정 정지',
                    danger: true,
                    separatorBefore: true,
                    disabled: !canManageUsers,
                    onSelect: () => setSuspendTarget(row),
                  },
            ]}
          />
        ),
      },
    ],
    [activateUser, canManageUsers, changeRole, pendingIds, resendInvite, toast],
  );

  const searchedUsers = useMemo(() => {
    const normalized = searchQuery.trim().toLowerCase();
    if (!normalized) return users;
    return users.filter(
      (user) =>
        user.displayName.toLowerCase().includes(normalized) ||
        user.email.toLowerCase().includes(normalized),
    );
  }, [searchQuery, users]);

  const detailUser = useMemo(
    () => users.find((user) => user.id === detailUserId) ?? null,
    [detailUserId, users],
  );

  const totalPages = Math.max(1, Math.ceil(searchedUsers.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedUsers = useMemo(
    () => searchedUsers.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [safePage, searchedUsers],
  );

  const validSelectedRowIds = useMemo(() => {
    if (selectedRowIds.length === 0) return [];
    const visibleIds = new Set(searchedUsers.map((user) => user.id));
    return selectedRowIds.filter((id) => visibleIds.has(id));
  }, [searchedUsers, selectedRowIds]);

  useUserQuerySync({
    role: roleFilter,
    q: debouncedSearch,
    page: safePage,
    sort: sortState,
  });

  const handleRoleFilterChange = (nextFilter: UserRoleFilter) => {
    setRoleFilter(nextFilter);
    setCurrentPage(1);
  };

  const handleSearchChange = (nextQuery: string) => {
    setSearchQuery(nextQuery);
    setCurrentPage(1);
  };

  const handleSortChange = (nextSort: TableSortState | null) => {
    if (!nextSort) {
      setSortState(null);
      setCurrentPage(1);
      return;
    }
    if (VALID_SORT_KEYS.has(nextSort.key as UserSortKey)) {
      setSortState({ key: nextSort.key as UserSortKey, direction: nextSort.direction });
      setCurrentPage(1);
    }
  };

  const handleToggleColumn = (columnId: UserSortKey) => {
    setHiddenColumnIds((prev) =>
      prev.includes(columnId) ? prev.filter((id) => id !== columnId) : [...prev, columnId],
    );
  };

  const displayError = error ?? initialError;
  const activeRoleLabel = ROLE_FILTER_OPTIONS.find((opt) => opt.value === roleFilter)?.label;
  const trimmedSearch = searchQuery.trim();
  const hasActiveFilters = roleFilter !== 'all' || trimmedSearch.length > 0;
  const activeFilterCount = (roleFilter !== 'all' ? 1 : 0) + (trimmedSearch.length > 0 ? 1 : 0);
  const seatRatio = totalCount / WORKSPACE_SEAT_LIMIT;
  const seatVariant = seatRatio >= 0.95 ? 'danger' : seatRatio >= 0.8 ? 'warning' : 'primary';

  return (
    <ProjectPanel
      bleed
      title="팀 멤버"
      description={`워크스페이스 멤버 ${totalCount}명의 상태와 권한을 관리합니다.`}
      actions={
        <div className={styles.actions}>
          <div className={styles.searchWrap}>
            <SearchInput
              name="userSearch"
              aria-label="팀 멤버 검색"
              placeholder="이름·이메일 검색"
              clearLabel="검색어 지우기"
              value={searchQuery}
              onValueChange={handleSearchChange}
            />
          </div>
          <ProjectPillSelect<UserRoleFilter>
            label="역할"
            options={ROLE_FILTER_OPTIONS}
            value={roleFilter}
            onValueChange={handleRoleFilterChange}
          />
          <Popover
            align="end"
            title="표시 컬럼 설정"
            trigger={
              <Button variant="secondary">
                {hiddenColumnIds.length > 0
                  ? `컬럼 (${TOGGLEABLE_COLUMNS.length - hiddenColumnIds.length}/${TOGGLEABLE_COLUMNS.length})`
                  : '컬럼 설정'}
              </Button>
            }
          >
            <div className={styles.columnMenu}>
              {TOGGLEABLE_COLUMNS.map((col) => (
                <Checkbox
                  key={col.id}
                  label={col.label}
                  checked={!hiddenColumnIds.includes(col.id)}
                  onCheckedChange={() => handleToggleColumn(col.id)}
                />
              ))}
              {hiddenColumnIds.length > 0 ? (
                <div className={styles.columnMenuFooter}>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setHiddenColumnIds([])}
                  >
                    전체 표시
                  </Button>
                </div>
              ) : null}
            </div>
          </Popover>
          <Popover
            align="end"
            title="역할별 권한 안내"
            trigger={<Button variant="secondary">권한 안내</Button>}
          >
            <ul className={styles.guideList}>
              <li className={styles.guideItem}>
                <span className={styles.guideRole}>관리자</span>
                <span className={styles.guideDesc}>결제·멤버·워크스페이스 설정 전체 제어</span>
              </li>
              <li className={styles.guideItem}>
                <span className={styles.guideRole}>매니저</span>
                <span className={styles.guideDesc}>팀 멤버 초대 및 권한 변경 가능</span>
              </li>
              <li className={styles.guideItem}>
                <span className={styles.guideRole}>일반 멤버</span>
                <span className={styles.guideDesc}>할당된 프로젝트 조회 및 참여</span>
              </li>
            </ul>
          </Popover>
          <Dialog
            open={inviteOpen}
            onOpenChange={handleInviteOpenChange}
            size="md"
            title="새 멤버 초대"
            description="초대할 멤버의 이름, 이메일, 초기 역할을 입력하세요."
            trigger={
              <Button variant="primary" disabled={!canManageUsers}>
                멤버 초대
              </Button>
            }
            footer={
              <>
                <Button variant="secondary" onClick={() => handleInviteOpenChange(false)}>
                  취소
                </Button>
                <Button
                  type="submit"
                  form="invite-member-form"
                  variant="primary"
                  loading={inviting}
                >
                  {inviting ? '초대 중...' : '초대 보내기'}
                </Button>
              </>
            }
          >
            <form
              id="invite-member-form"
              noValidate
              className={styles.form}
              onSubmit={(e) => {
                void handleInviteSubmit(e);
              }}
            >
              {totalCount >= WORKSPACE_SEAT_LIMIT && (
                <Alert variant="warning">
                  워크스페이스 좌석 한도({WORKSPACE_SEAT_LIMIT}석)에 도달했습니다. 추가 초대 전 요금제
                  업그레이드가 필요할 수 있습니다.
                </Alert>
              )}
              {inviteError && <Alert variant="danger">{inviteError}</Alert>}
              <Field label="이름" required error={fieldErrors.name}>
                <Input
                  name="inviteName"
                  placeholder="홍길동"
                  value={inviteName}
                  onChange={(e) => {
                    setInviteName(e.target.value);
                    if (fieldErrors.name) {
                      setFieldErrors((prev) => ({ ...prev, name: undefined }));
                    }
                  }}
                />
              </Field>
              <Field label="이메일" required error={fieldErrors.email}>
                <Input
                  name="inviteEmail"
                  type="email"
                  placeholder="hong@example.com"
                  value={inviteEmail}
                  onChange={(e) => {
                    setInviteEmail(e.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({ ...prev, email: undefined }));
                    }
                  }}
                />
              </Field>
              <Field
                label="초대 역할"
                labelAs="span"
                description="초대 수락 직후 적용되는 기본 권한입니다."
              >
                <RadioGroup<UserRole>
                  name="inviteRole"
                  options={INVITE_ROLE_RADIO_OPTIONS}
                  value={inviteRole}
                  onValueChange={setInviteRole}
                />
              </Field>
              <Field
                label="초대 메시지"
                description="선택 사항 · 초대 메일 본문에 함께 표시됩니다."
              >
                <Textarea
                  name="inviteNote"
                  rows={3}
                  placeholder="팀에 합류하신 것을 환영합니다."
                  value={inviteNote}
                  onChange={(e) => setInviteNote(e.target.value)}
                />
              </Field>
              <div className={styles.optionGroup}>
                <Switch
                  name="sendWelcomeEmail"
                  label="초대 메일 즉시 발송"
                  description="끄면 초대 링크만 생성하고 메일은 보내지 않습니다."
                  checked={sendWelcomeEmail}
                  onCheckedChange={setSendWelcomeEmail}
                />
                <Field error={fieldErrors.policy}>
                  <Checkbox
                    name="agreedPolicy"
                    label="초대 권한 및 보안 정책에 동의합니다"
                    checked={agreedPolicy}
                    onCheckedChange={(next) => {
                      const checked = next === true;
                      setAgreedPolicy(checked);
                      if (checked && fieldErrors.policy) {
                        setFieldErrors((prev) => ({ ...prev, policy: undefined }));
                      }
                    }}
                  />
                </Field>
              </div>
            </form>
          </Dialog>
        </div>
      }
    >
      {!canManageUsers && (
        <Alert variant="info" flush>
          읽기 전용 세션(일반 멤버): 멤버 초대·권한 변경·계정 정지는 관리자 또는 매니저 권한이 필요합니다.
        </Alert>
      )}
      {displayError && (
        <Alert variant="danger" flush>
          {displayError}
        </Alert>
      )}
      <div className={styles.quotaBar}>
        <Progress
          size="sm"
          variant={seatVariant}
          label="워크스페이스 좌석 사용률"
          value={totalCount}
          max={WORKSPACE_SEAT_LIMIT}
          valueText={`${totalCount} / ${WORKSPACE_SEAT_LIMIT}석`}
        />
      </div>
      {hasActiveFilters ? (
        <div className={styles.activeFilters} aria-label="활성 필터">
          {roleFilter !== 'all' && activeRoleLabel ? (
            <Tag label="역할" variant="primary" onRemove={() => handleRoleFilterChange('all')}>
              {activeRoleLabel}
            </Tag>
          ) : null}
          {trimmedSearch ? (
            <Tag label="검색" variant="neutral" onRemove={() => handleSearchChange('')}>
              {trimmedSearch}
            </Tag>
          ) : null}
          {activeFilterCount >= 2 ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                handleRoleFilterChange('all');
                handleSearchChange('');
              }}
            >
              전체 초기화
            </Button>
          ) : null}
        </div>
      ) : null}
      {canManageUsers && validSelectedRowIds.length > 0 ? (
        <div
          className={styles.bulkBar}
          role="region"
          aria-label="선택된 멤버 일괄 작업"
        >
          <span className={styles.bulkCount}>{validSelectedRowIds.length}명 선택됨</span>
          <div className={styles.bulkActions}>
            <DropdownMenu
              align="start"
              ariaLabel="선택 멤버 역할 일괄 변경"
              trigger={
                <Button variant="secondary" size="sm" loading={bulkUpdating}>
                  역할 일괄 변경
                </Button>
              }
              items={ROLE_EDIT_OPTIONS.map((option) => ({
                id: `bulk-role-${option.value}`,
                label: `${option.label}(으)로 변경`,
                disabled: bulkUpdating,
                onSelect: () => {
                  const targetIds = [...validSelectedRowIds];
                  void bulkUpdateRole(targetIds, option.value).then((res) => {
                    if (res) {
                      setSelectedRowIds([]);
                      toast({
                        variant: 'success',
                        title: `${res.updated.length}명의 역할을 변경했습니다.`,
                        description: `선택된 멤버 권한이 ${option.label}(으)로 일괄 변경되었습니다.`,
                      });
                    }
                  });
                },
              }))}
            />
            <Button
              variant="danger"
              size="sm"
              disabled={bulkUpdating}
              onClick={() => setBulkSuspendOpen(true)}
            >
              일괄 계정 정지
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={bulkUpdating}
              onClick={() => setSelectedRowIds([])}
            >
              선택 해제
            </Button>
          </div>
        </div>
      ) : null}
      <Table
        borderless
        selectable={canManageUsers}
        selectedRowIds={validSelectedRowIds}
        onSelectedRowIdsChange={setSelectedRowIds}
        getRowSelectLabel={(row) => `${row.displayName} 선택`}
        hiddenColumnIds={hiddenColumnIds}
        data={paginatedUsers}
        columns={columns}
        getRowKey={(row) => row.id}
        sortState={sortState}
        onSortChange={handleSortChange}
        emptyMessage={
          <EmptyState
            compact
            title="조건에 해당하는 멤버가 없습니다."
            description="다른 역할 필터를 선택하거나 새 멤버를 초대해 보세요."
            action={
              roleFilter !== 'all' || searchQuery.trim() ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    handleRoleFilterChange('all');
                    handleSearchChange('');
                  }}
                >
                  필터 초기화
                </Button>
              ) : undefined
            }
          />
        }
      />
      {searchedUsers.length > 0 && (
        <Pagination
          flush
          page={safePage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          summary={`총 ${searchedUsers.length}명 · ${safePage} / ${totalPages} 페이지`}
        />
      )}
      <Drawer
        open={Boolean(detailUser)}
        onOpenChange={(next) => {
          if (!next) setDetailUserId(null);
        }}
        title={detailUser ? `${detailUser.displayName} 상세 정보` : '멤버 상세'}
        description={detailUser?.email}
        closeLabel="상세 패널 닫기"
        footer={
          detailUser ? (
            <>
              <Button variant="secondary" onClick={() => setDetailUserId(null)}>
                닫기
              </Button>
              {detailUser.status === 'suspended' ? (
                <Button
                  variant="primary"
                  disabled={!canManageUsers}
                  loading={updatingId === detailUser.id}
                  onClick={() => {
                    const target = detailUser;
                    void activateUser(target.id).then((ok) => {
                      if (ok) {
                        toast({
                          variant: 'success',
                          title: '멤버 계정을 다시 활성화했습니다.',
                          description: `${target.displayName} (${target.email}) 계정이 활성 상태로 복구되었습니다.`,
                        });
                      }
                    });
                  }}
                >
                  계정 다시 활성화
                </Button>
              ) : (
                <Button
                  variant="danger"
                  disabled={!canManageUsers}
                  onClick={() => setSuspendTarget(detailUser)}
                >
                  계정 정지
                </Button>
              )}
            </>
          ) : null
        }
      >
        {detailUser ? (
          <div>
            <div className={styles.drawerProfile}>
              <Avatar name={detailUser.displayName} size="lg" />
              <div className={styles.drawerProfileMeta}>
                <strong>{detailUser.displayName}</strong>
                <div className={styles.drawerEmailRow}>
                  <span className={styles.drawerEmail}>{detailUser.email}</span>
                  <CopyButton
                    value={detailUser.email}
                    label="이메일 복사"
                    copiedLabel="복사됨"
                  />
                </div>
              </div>
            </div>
            <dl className={styles.drawerList}>
              <dt className={styles.drawerTerm}>상태</dt>
              <dd className={styles.drawerValue}>
                <Badge variant={STATUS_BADGE_MAP[detailUser.status].variant}>
                  {STATUS_BADGE_MAP[detailUser.status].label}
                </Badge>
              </dd>
              <dt className={styles.drawerTerm}>권한</dt>
              <dd className={styles.drawerValue}>
                {ROLE_EDIT_OPTIONS.find((opt) => opt.value === detailUser.role)?.label ??
                  detailUser.role}
              </dd>
              <dt className={styles.drawerTerm}>가입일</dt>
              <dd className={styles.drawerValue}>{detailUser.joinedAtLabel}</dd>
            </dl>
            <div className={styles.drawerSection}>
              <Separator label="권한 및 보안" />
              <Accordion
                variant="flush"
                defaultValue="permissions"
                items={[
                  {
                    value: 'permissions',
                    title: '역할별 허용 권한',
                    content:
                      detailUser.role === 'admin'
                        ? '워크스페이스 결제, 멤버 초대·정지, 보안 정책을 모두 관리할 수 있습니다.'
                        : detailUser.role === 'manager'
                          ? '새 멤버 초대와 일반 멤버 역할 조정이 가능하며 결제 변경은 제한됩니다.'
                          : '할당된 프로젝트와 청구 현황 읽기 전용 조회만 허용됩니다.',
                  },
                  {
                    value: 'security',
                    title: '보안 및 접근 정책',
                    content:
                      detailUser.status === 'suspended'
                        ? '현재 정지 상태이므로 모든 세션과 API 토큰 접근이 차단되어 있습니다.'
                        : '워크스페이스 2단계 인증 정책이 적용되며 마지막 로그인 이력이 감사 로그에 기록됩니다.',
                  },
                ]}
              />
            </div>
          </div>
        ) : null}
      </Drawer>
      <AlertDialog
        open={Boolean(suspendTarget)}
        onOpenChange={(next) => {
          if (!next) setSuspendTarget(null);
        }}
        variant="danger"
        title={
          suspendTarget
            ? `${suspendTarget.displayName}님의 계정을 정지할까요?`
            : '멤버 계정을 정지할까요?'
        }
        description="정지된 멤버는 다시 활성화하기 전까지 워크스페이스에 로그인할 수 없습니다."
        cancelLabel="취소"
        confirmLabel="계정 정지"
        loading={Boolean(suspendTarget && updatingId === suspendTarget.id)}
        onConfirm={async () => {
          if (!suspendTarget) return;
          const target = suspendTarget;
          const ok = await suspendUser(target.id);
          setSuspendTarget(null);
          if (ok) {
            toast({
              variant: 'warning',
              title: '멤버 계정을 정지했습니다.',
              description: `${target.displayName} (${target.email}) 계정이 정지 상태로 변경되었습니다.`,
            });
          }
        }}
      />
      <AlertDialog
        open={bulkSuspendOpen}
        onOpenChange={(next) => {
          if (!next) setBulkSuspendOpen(false);
        }}
        variant="danger"
        title={`선택한 ${validSelectedRowIds.length}명의 계정을 정지할까요?`}
        description="정지된 멤버들은 다시 활성화하기 전까지 워크스페이스에 로그인할 수 없습니다."
        cancelLabel="취소"
        confirmLabel="일괄 계정 정지"
        loading={bulkUpdating}
        onConfirm={async () => {
          const targetIds = [...validSelectedRowIds];
          const res = await bulkUpdateStatus(targetIds, 'suspended');
          setBulkSuspendOpen(false);
          if (res) {
            setSelectedRowIds([]);
            toast({
              variant: 'warning',
              title: `${res.updated.length}명의 계정을 정지했습니다.`,
              description: '선택한 멤버 상태가 정지로 일괄 변경되었습니다.',
            });
          }
        }}
      />
    </ProjectPanel>
  );
}
