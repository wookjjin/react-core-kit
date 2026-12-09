'use client';

import { Badge, type BadgeVariant } from '@repo/core/ui';
import {
  Collapse,
  Menu,
  Popover,
  Roll,
  Stage,
  Window,
  type Act,
  type Layout,
  type Theme,
} from './kit';
import './RolePermissionDemo.css';

type RoleLabel = '관리자' | '매니저' | '일반 멤버';
type FilterLabel = '전체' | '매니저';

interface DemoState {
  roleMenuOpen: boolean;
  jiwooRole: RoleLabel;
  wash: boolean;
  filterMenuOpen: boolean;
  roleFilter: FilterLabel;
}

interface DemoMember {
  id: string;
  name: string;
  email: string;
  statusLabel: string;
  statusVariant: BadgeVariant;
  role: RoleLabel;
  editable?: boolean;
}

const MEMBERS: ReadonlyArray<DemoMember> = [
  {
    id: 'm1',
    name: '김서연',
    email: 'seoyeon.kim@example.com',
    statusLabel: '활성',
    statusVariant: 'success',
    role: '관리자',
  },
  {
    id: 'm2',
    name: '이도현',
    email: 'dohyun.lee@example.com',
    statusLabel: '활성',
    statusVariant: 'success',
    role: '매니저',
  },
  {
    id: 'm3',
    name: '박지우',
    email: 'jiwoo.park@example.com',
    statusLabel: '초대됨',
    statusVariant: 'warning',
    role: '일반 멤버',
    editable: true,
  },
  {
    id: 'm4',
    name: '정하늘',
    email: 'haneul.jung@example.com',
    statusLabel: '활성',
    statusVariant: 'success',
    role: '일반 멤버',
  },
];

const ROLE_OPTIONS: ReadonlyArray<RoleLabel> = ['관리자', '매니저', '일반 멤버'];
const FILTER_OPTIONS: ReadonlyArray<FilterLabel> = ['전체', '매니저'];

const INITIAL_STATE: DemoState = {
  roleMenuOpen: false,
  jiwooRole: '일반 멤버',
  wash: false,
  filterMenuOpen: false,
  roleFilter: '전체',
};

const POSTER_STATE: DemoState = {
  roleMenuOpen: false,
  jiwooRole: '매니저',
  wash: false,
  filterMenuOpen: false,
  roleFilter: '전체',
};

async function script(a: Act<DemoState>) {
  await a.wait(700);

  // Beat 1: Open 박지우's role dropdown
  a.mark('open-role');
  await a.move({ at: 'role-trigger', x: 0.78, y: 0.52 });
  await a.wait(180);
  await a.click({ at: 'role-trigger', x: 0.78, y: 0.52 });
  await a.set({ roleMenuOpen: true });
  await a.wait(450);

  // Beat 2: Pick 매니저, apply wash & roll summary count
  a.mark('select-role');
  await a.move({ at: 'role-opt-1', x: 0.65, y: 0.52 });
  await a.wait(280);
  await a.click();
  await a.set({ roleMenuOpen: false, jiwooRole: '매니저', wash: true });
  await a.wait(900);
  await a.set({ wash: false });
  await a.wait(450);

  // Beat 3: Open header pill filter and narrow down to 매니저
  a.mark('filter');
  await a.move({ at: 'filter-pill', x: 0.78, y: 0.52 });
  await a.wait(180);
  await a.click({ at: 'filter-pill', x: 0.78, y: 0.52 });
  await a.set({ filterMenuOpen: true });
  await a.wait(450);
  await a.move({ at: 'filter-opt-1', x: 0.65, y: 0.52 });
  await a.wait(280);
  await a.click();
  await a.set({ filterMenuOpen: false, roleFilter: '매니저' });
  await a.move({ at: 'summary-foot', x: 0.2, y: 0.5 }, { duration: 420 });
  await a.wait(2000);
}

function clampLeft(rawLeft: number, menuWidth: number, layout: Layout): number {
  const stageWidth = layout === 'compact' ? 358 : 660;
  return Math.min(Math.max(16, rawLeft), stageWidth - menuWidth - 16);
}

function ChevronSvg() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="ac-chevron"
    >
      <path d="M4 6l4 4 4-4" />
    </svg>
  );
}

function CheckSvg() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3.5 8.5l3 3 6-6.5" />
    </svg>
  );
}

export interface RolePermissionDemoProps {
  theme: Theme;
}

/** Interactive Stageshow scene demonstrating Core Console's role change and filtering flow. */
export function RolePermissionDemo({ theme }: RolePermissionDemoProps) {
  return (
    <div className="ac-demo" data-theme={theme === 'dark' ? 'dark' : undefined}>
      <Stage<DemoState>
        width={660}
        height={400}
        compact={{ below: 560, width: 358, height: 400 }}
        theme={theme}
        initial={INITIAL_STATE}
        poster={POSTER_STATE}
        script={script}
        play="once"
        cursor={{ at: { at: 'summary-foot', x: 0.15, y: 0.5 } }}
      >
        {(s, rect, layout) => {
          const managerCount = 1 + (s.jiwooRole === '매니저' ? 1 : 0);
          const visibleCount = s.roleFilter === '전체' ? MEMBERS.length : managerCount;

          const roleTriggerRect = rect('role-trigger');
          const roleMenuWidth = layout === 'compact' ? 116 : 128;
          const rolePopoverStyle = {
            left: clampLeft(
              roleTriggerRect.x + roleTriggerRect.width - roleMenuWidth,
              roleMenuWidth,
              layout,
            ),
            top: roleTriggerRect.y + roleTriggerRect.height + 4,
            width: roleMenuWidth,
          };

          const filterRect = rect('filter-pill');
          const filterMenuWidth = 128;
          const filterPopoverStyle = {
            left: clampLeft(
              filterRect.x + filterRect.width - filterMenuWidth,
              filterMenuWidth,
              layout,
            ),
            top: filterRect.y + filterRect.height + 6,
            width: filterMenuWidth,
          };

          return (
            <>
              <Window
                title="팀 멤버"
                className="ac-win"
                toolbar={
                  <span
                    className="ac-filter-pill"
                    data-target="filter-pill"
                    data-cursor="pointer"
                    data-on={s.filterMenuOpen || undefined}
                  >
                    <span>
                      역할: <Roll variant="fade">{s.roleFilter}</Roll>
                    </span>
                    <ChevronSvg />
                  </span>
                }
              >
                <div className="ac-body">
                  <div className="ac-row ac-row--head">
                    <span>이름</span>
                    <span>상태</span>
                    <span>권한</span>
                  </div>

                  {MEMBERS.map((member) => {
                    const effectiveRole = member.editable ? s.jiwooRole : member.role;
                    const isVisible =
                      s.roleFilter === '전체' || effectiveRole === '매니저';

                    const rowNode = (
                      <div key={member.id} className="ac-row">
                        <div className="ac-identity">
                          <span className="ac-name">{member.name}</span>
                          <span className="ac-email">{member.email}</span>
                        </div>
                        <span>
                          <Badge variant={member.statusVariant}>{member.statusLabel}</Badge>
                        </span>
                        {member.editable ? (
                          <span
                            className="ac-role-trigger"
                            data-target="role-trigger"
                            data-cursor="pointer"
                            data-on={s.roleMenuOpen || undefined}
                            data-wash={s.wash || undefined}
                          >
                            <span className="ac-role-text">
                              <Roll variant="fade">{effectiveRole}</Roll>
                            </span>
                            <ChevronSvg />
                          </span>
                        ) : (
                          <span className="ac-role-text">{effectiveRole}</span>
                        )}
                      </div>
                    );

                    if (member.role !== '매니저' && !member.editable) {
                      return (
                        <Collapse key={member.id} open={isVisible}>
                          {rowNode}
                        </Collapse>
                      );
                    }

                    return rowNode;
                  })}

                  <div className="ac-row ac-row--foot" data-target="summary-foot">
                    <span>요약</span>
                    <span className="ac-foot-meta">
                      표시 <Roll delay={220}>{String(visibleCount)}</Roll>명 · 매니저{' '}
                      <Roll delay={220}>{String(managerCount)}</Roll>명
                    </span>
                  </div>
                </div>
              </Window>

              <Popover show={s.roleMenuOpen} origin="top right" className="ac-pop" style={rolePopoverStyle}>
                <Menu
                  items={ROLE_OPTIONS.map((option) => (
                    <span key={option} className="ac-menu-item">
                      <span className="ac-menu-tick">
                        {option === s.jiwooRole && <CheckSvg />}
                      </span>
                      <span>{option}</span>
                    </span>
                  ))}
                  targets={ROLE_OPTIONS.map((_, idx) => `role-opt-${idx}`)}
                />
              </Popover>

              <Popover show={s.filterMenuOpen} origin="top right" className="ac-pop" style={filterPopoverStyle}>
                <Menu
                  items={FILTER_OPTIONS.map((option) => (
                    <span key={option} className="ac-menu-item">
                      <span className="ac-menu-tick">
                        {option === s.roleFilter && <CheckSvg />}
                      </span>
                      <span>{option}</span>
                    </span>
                  ))}
                  targets={FILTER_OPTIONS.map((_, idx) => `filter-opt-${idx}`)}
                />
              </Popover>
            </>
          );
        }}
      </Stage>
    </div>
  );
}
