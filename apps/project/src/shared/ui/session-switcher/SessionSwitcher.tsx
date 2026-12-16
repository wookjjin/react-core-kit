'use client';

import { useState } from 'react';
import {
  Check,
  ChevronDown,
  RotateCcw,
  ShieldCheck,
  User,
  UserCog,
  type LucideIcon,
} from 'lucide-react';
import { Badge, useToast } from '@repo/core/ui';
import { Popover as HeadlessPopover } from '@repo/headless/ui/popover';
import {
  SESSION_ROLE_META,
  SESSION_ROLES,
  type SessionRole,
} from '@/shared/lib';
import { useConsoleSession } from '@/shared/ui/session-provider';
import styles from './SessionSwitcher.module.css';

const ROLE_ICONS: Record<SessionRole, LucideIcon> = {
  admin: ShieldCheck,
  manager: UserCog,
  member: User,
};

/**
 * Header persona switcher backed by signed HMAC session cookies (`/api/auth/session`).
 * Lets operators preview `admin`, `manager`, and `member` RBAC permissions live.
 */
export function SessionSwitcher() {
  const { session, switching, switchRole, resetSession } = useConsoleSession();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const currentRole: SessionRole = session?.role ?? 'admin';
  const currentMeta = SESSION_ROLE_META[currentRole];
  const ActiveIcon = ROLE_ICONS[currentRole];
  const isDefaultDemo = session?.isDemoFallback ?? true;

  const handleSelectRole = async (nextRole: SessionRole) => {
    if (switching) return;
    if (session && !session.isDemoFallback && session.role === nextRole) {
      setOpen(false);
      return;
    }

    const updated = await switchRole(nextRole);
    setOpen(false);
    if (updated) {
      const meta = SESSION_ROLE_META[updated.role];
      toast({
        variant: 'info',
        title: `세션 역할을 ${meta.label}(으)로 전환했습니다.`,
        description: `${updated.name} · ${meta.description}`,
      });
    } else {
      toast({
        variant: 'danger',
        title: '세션 역할 전환에 실패했습니다.',
        description: '잠시 후 다시 시도해 주세요.',
      });
    }
  };

  const handleReset = async () => {
    if (switching || isDefaultDemo) return;
    const restored = await resetSession();
    setOpen(false);
    if (restored) {
      toast({
        variant: 'info',
        title: '기본 데모 세션(관리자)으로 복구했습니다.',
        description: `${restored.name} · 전체 관리 권한 활성화`,
      });
    }
  };

  return (
    <HeadlessPopover.Root open={open} onOpenChange={setOpen}>
      <HeadlessPopover.Trigger
        className={styles.triggerBtn}
        aria-label={`세션 역할 전환: ${currentMeta.shortLabel}`}
        title={`현재 세션: ${session?.name ?? currentMeta.demoName} (${currentMeta.label})`}
        disabled={switching}
        data-signed={!isDefaultDemo ? '' : undefined}
      >
        <ActiveIcon size={14} strokeWidth={1.75} aria-hidden="true" className={styles.icon} />
        <span className={styles.triggerLabel}>{currentMeta.shortLabel}</span>
        <ChevronDown size={13} strokeWidth={1.75} aria-hidden="true" className={styles.chevron} />
      </HeadlessPopover.Trigger>

      <HeadlessPopover.Portal>
        <HeadlessPopover.Content
          align="end"
          side="bottom"
          sideOffset={6}
          className={styles.popover}
        >
          <div className={styles.header}>
            <div className={styles.headerMeta}>
              <span className={styles.headerName}>
                {session?.name ?? currentMeta.demoName}
              </span>
              <span className={styles.headerRole}>{currentMeta.label}</span>
            </div>
            <Badge variant={isDefaultDemo ? 'neutral' : 'success'}>
              {isDefaultDemo ? '데모 기본' : '서명 세션'}
            </Badge>
          </div>

          <div className={styles.roleList} role="group" aria-label="세션 역할 선택">
            {SESSION_ROLES.map((role) => {
              const meta = SESSION_ROLE_META[role];
              const RoleIcon = ROLE_ICONS[role];
              const selected = currentRole === role;

              return (
                <button
                  key={role}
                  type="button"
                  className={styles.roleBtn}
                  aria-pressed={selected}
                  disabled={switching}
                  data-selected={selected ? '' : undefined}
                  onClick={() => {
                    void handleSelectRole(role);
                  }}
                >
                  <span className={styles.roleBtnTop}>
                    <span className={styles.roleBtnIdentity}>
                      <RoleIcon size={14} strokeWidth={1.75} aria-hidden="true" className={styles.roleIcon} />
                      <span className={styles.roleTitle}>{meta.label}</span>
                      <span className={styles.roleDemoName}>{meta.demoName}</span>
                    </span>
                    {selected ? (
                      <Check size={14} strokeWidth={1.85} aria-hidden="true" className={styles.checkIcon} />
                    ) : null}
                  </span>
                  <span className={styles.roleDesc}>{meta.description}</span>
                </button>
              );
            })}
          </div>

          <div className={styles.footer}>
            <button
              type="button"
              className={styles.resetBtn}
              disabled={switching || isDefaultDemo}
              onClick={() => {
                void handleReset();
              }}
            >
              <RotateCcw size={13} strokeWidth={1.75} aria-hidden="true" className={styles.icon} />
              <span>데모 기본(관리자)으로 복구</span>
            </button>
          </div>
        </HeadlessPopover.Content>
      </HeadlessPopover.Portal>
    </HeadlessPopover.Root>
  );
}
