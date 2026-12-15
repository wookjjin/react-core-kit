import { z } from 'zod';
import {
  EMAIL_PATTERN,
  MAX_EMAIL_LENGTH,
  MAX_FILE_NAME_LENGTH,
  MAX_USER_NAME_LENGTH,
} from '@/app/api/_lib/request';

export const roleSchema = z.enum(['admin', 'manager', 'member'], {
  error: '올바른 역할을 선택해 주세요.',
});

export const userStatusSchema = z.enum(['active', 'invited', 'suspended'], {
  error: '올바른 사용자 상태가 아닙니다.',
});

export const billingPlanSchema = z.enum(['Starter', 'Pro', 'Enterprise'], {
  error: '올바른 요금제를 선택해 주세요.',
});

export const workspaceTeamIdSchema = z.enum(
  ['platform', 'product', 'design', 'security', 'finance'],
  { error: '기본 배정 팀을 최소 1개 이상 선택해 주세요.' },
);

export const createUserSchema = z.object({
  name: z
    .string({ error: '이름을 입력해 주세요.' })
    .trim()
    .min(1, '이름을 입력해 주세요.')
    .max(MAX_USER_NAME_LENGTH, `이름은 ${MAX_USER_NAME_LENGTH}자 이하로 입력해 주세요.`),
  email: z
    .string({ error: '올바른 이메일 주소를 입력해 주세요.' })
    .trim()
    .toLowerCase()
    .min(1, '올바른 이메일 주소를 입력해 주세요.')
    .max(MAX_EMAIL_LENGTH, '올바른 이메일 주소를 입력해 주세요.')
    .refine((value) => EMAIL_PATTERN.test(value), '올바른 이메일 주소를 입력해 주세요.'),
  role: roleSchema,
});

export const updateUserRoleSchema = z.object({
  role: roleSchema,
});

export const updateUserStatusSchema = z.object({
  status: userStatusSchema,
});

export const updateBillingPlanSchema = z.object({
  plan: billingPlanSchema,
});

export const updateWorkspaceSettingsSchema = z.object({
  seatLimit: z
    .number({ error: '최대 좌석 수는 10석~100석 사이여야 합니다.' })
    .refine(
      (n) => Number.isFinite(n) && n >= 10 && n <= 100,
      '최대 좌석 수는 10석~100석 사이여야 합니다.',
    ),
  alertThresholdPct: z
    .number({ error: '알림 임계값은 50%~95% 사이여야 합니다.' })
    .refine(
      (n) => Number.isFinite(n) && n >= 50 && n <= 95,
      '알림 임계값은 50%~95% 사이여야 합니다.',
    ),
  defaultTeams: z
    .array(workspaceTeamIdSchema, { error: '기본 배정 팀을 최소 1개 이상 선택해 주세요.' })
    .min(1, '기본 배정 팀을 최소 1개 이상 선택해 주세요.')
    .transform((teams) => Array.from(new Set(teams))),
});

export const bulkImportSchema = z.object({
  fileName: z
    .string({ error: '.csv 형식의 파일만 일괄 초대할 수 있습니다.' })
    .trim()
    .min(1, '.csv 형식의 파일만 일괄 초대할 수 있습니다.')
    .max(MAX_FILE_NAME_LENGTH, '.csv 형식의 파일만 일괄 초대할 수 있습니다.')
    .refine(
      (name) => !/[/\\]/.test(name) && name.toLowerCase().endsWith('.csv'),
      '.csv 형식의 파일만 일괄 초대할 수 있습니다.',
    ),
  rowCount: z
    .number({ error: '가져올 멤버 수는 1명~500명 사이여야 합니다.' })
    .int('가져올 멤버 수는 1명~500명 사이여야 합니다.')
    .min(1, '가져올 멤버 수는 1명~500명 사이여야 합니다.')
    .max(500, '가져올 멤버 수는 1명~500명 사이여야 합니다.'),
});

export const switchSessionRoleSchema = z.object({
  role: roleSchema,
});

const bulkUserIdsSchema = z
  .array(
    z
      .string({ error: '유효한 사용자 ID가 필요합니다.' })
      .trim()
      .min(1, '유효한 사용자 ID가 필요합니다.'),
    { error: '대상 멤버를 1명 이상 선택해 주세요.' },
  )
  .min(1, '대상 멤버를 1명 이상 선택해 주세요.')
  .max(50, '한 번에 최대 50명까지 변경할 수 있습니다.')
  .transform((ids) => Array.from(new Set(ids)));

export const bulkUpdateUsersSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('role'),
    ids: bulkUserIdsSchema,
    role: roleSchema,
  }),
  z.object({
    action: z.literal('status'),
    ids: bulkUserIdsSchema,
    status: userStatusSchema,
  }),
]);
