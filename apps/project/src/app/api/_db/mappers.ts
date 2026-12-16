import type {
  AuditLogRecord,
  AuditResource,
  AuditTone,
} from '@/app/api/_mock/auditStore';
import type {
  MockBillingAccountRecord,
  MockBillingInvoiceRecord,
  MockBillingPlan,
  MockPaymentStatus,
} from '@/app/api/_mock/billingStore';
import type {
  MockBulkImportSummary,
  MockWorkspaceSettingsRecord,
  MockWorkspaceTeamId,
} from '@/app/api/_mock/settingsStore';
import type { MockUserRecord } from '@/app/api/_mock/usersStore';

export interface UserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  joinedAt: string;
}

export interface BillingAccountRow {
  accountId: string;
  ownerDisplayName: string;
  billingEmail: string;
  plan: string;
  monthlyAmountUsd: number;
  paymentStatus: string;
  nextBillingDate: string;
  paymentMethod: string;
}

export interface BillingInvoiceRow {
  invoiceId: string;
  accountId: string;
  issuedAt: string;
  amountUsd: number;
  status: string;
}

export interface WorkspaceSettingsRow {
  id: string;
  workspaceName: string;
  seatLimit: number;
  alertThresholdPct: number;
  defaultTeamsJson: string;
  lastBulkImportJson: string | null;
  updatedAt: string;
}

export interface AuditLogRow {
  id: number;
  event: string;
  actor: string;
  actorRole: string;
  resource: string;
  action: string;
  target: string;
  tone: string;
  requestId: string | null;
  timestamp: string;
}

export function toUserRecord(row: UserRow): MockUserRecord {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role as MockUserRecord['role'],
    status: row.status as MockUserRecord['status'],
    joined_at: row.joinedAt,
  };
}

export function computeNextUserId(existingIds: ReadonlyArray<string>): string {
  let maxNumber = 0;
  for (const id of existingIds) {
    const match = /^usr_(\d+)$/.exec(id);
    if (match) {
      const value = Number.parseInt(match[1]!, 10);
      if (Number.isFinite(value) && value > maxNumber) {
        maxNumber = value;
      }
    }
  }
  return `usr_${maxNumber + 1}`;
}

export function toBillingAccounts(
  accountRows: ReadonlyArray<BillingAccountRow>,
  invoiceRows: ReadonlyArray<BillingInvoiceRow>,
): MockBillingAccountRecord[] {
  const invoicesByAccount = new Map<string, MockBillingInvoiceRecord[]>();
  for (const row of invoiceRows) {
    const list = invoicesByAccount.get(row.accountId) ?? [];
    list.push({
      invoiceId: row.invoiceId,
      issuedAt: row.issuedAt,
      amountUsd: row.amountUsd,
      status: row.status as MockPaymentStatus,
    });
    invoicesByAccount.set(row.accountId, list);
  }

  return accountRows.map((account) => ({
    accountId: account.accountId,
    ownerDisplayName: account.ownerDisplayName,
    billingEmail: account.billingEmail,
    plan: account.plan as MockBillingPlan,
    monthlyAmountUsd: account.monthlyAmountUsd,
    paymentStatus: account.paymentStatus as MockPaymentStatus,
    nextBillingDate: account.nextBillingDate,
    paymentMethod: account.paymentMethod,
    invoices: invoicesByAccount.get(account.accountId) ?? [],
  }));
}

export function toWorkspaceSettings(row: WorkspaceSettingsRow): MockWorkspaceSettingsRecord {
  return {
    workspaceName: row.workspaceName,
    seatLimit: row.seatLimit,
    alertThresholdPct: row.alertThresholdPct,
    defaultTeams: JSON.parse(row.defaultTeamsJson) as MockWorkspaceTeamId[],
    lastBulkImport: row.lastBulkImportJson
      ? (JSON.parse(row.lastBulkImportJson) as MockBulkImportSummary)
      : null,
    updatedAt: row.updatedAt,
  };
}

export function toAuditLogRecord(row: AuditLogRow): AuditLogRecord {
  return {
    id: row.id,
    event: row.event === 'complete' ? 'complete' : 'audit',
    actor: row.actor,
    actorRole: row.actorRole as AuditLogRecord['actorRole'],
    resource: row.resource as AuditResource,
    action: row.action,
    target: row.target,
    tone: row.tone as AuditTone,
    requestId: row.requestId,
    timestamp: row.timestamp,
  };
}
