import { and, asc, desc, eq, gt, inArray, sql } from 'drizzle-orm';
import { publishAuditEvent } from '@/app/api/_db/auditBus';
import { getPostgresDb } from '@/app/api/_db/client';
import {
  computeNextUserId,
  toAuditLogRecord,
  toBillingAccounts,
  toUserRecord,
  toWorkspaceSettings,
} from '@/app/api/_db/mappers';
import {
  auditLogs,
  billingAccounts,
  billingInvoices,
  users,
  workspaceSettings,
} from '@/app/api/_db/schema.pg';
import type {
  AuditLogRecord,
  CreateAuditLogInput,
  ListAuditLogsOptions,
} from '@/app/api/_mock/auditStore';
import { PLAN_PRICE_USD } from '@/app/api/_mock/billingStore';
import type {
  AuditLogRepository,
  BillingRepository,
  SettingsRepository,
  UserRepository,
} from '@/app/api/_lib/repositories';

export const pgUserRepository: UserRepository = {
  async list() {
    const db = await getPostgresDb();
    const rows = await db.select().from(users);
    return rows.map(toUserRecord);
  },

  async findById(id) {
    const db = await getPostgresDb();
    const [row] = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return row ? toUserRecord(row) : null;
  },

  async findByEmail(email) {
    const db = await getPostgresDb();
    const normalized = email.trim().toLowerCase();
    const [row] = await db
      .select()
      .from(users)
      .where(sql`lower(${users.email}) = ${normalized}`)
      .limit(1);
    return row ? toUserRecord(row) : null;
  },

  async create(params) {
    const db = await getPostgresDb();
    const existing = await db.select({ id: users.id }).from(users);
    const id = computeNextUserId(existing.map((row) => row.id));
    const joinedAt = new Date().toISOString();
    const [inserted] = await db
      .insert(users)
      .values({
        id,
        name: params.name,
        email: params.email,
        role: params.role,
        status: 'invited',
        joinedAt,
      })
      .returning();
    return toUserRecord(inserted!);
  },

  async updateRole(id, role) {
    const db = await getPostgresDb();
    const [updated] = await db
      .update(users)
      .set({ role })
      .where(eq(users.id, id))
      .returning();
    return updated ? toUserRecord(updated) : null;
  },

  async updateStatus(id, status) {
    const db = await getPostgresDb();
    const [updated] = await db
      .update(users)
      .set({ status })
      .where(eq(users.id, id))
      .returning();
    return updated ? toUserRecord(updated) : null;
  },

  async bulkUpdate(params) {
    const uniqueIds = Array.from(new Set(params.ids));
    if (uniqueIds.length === 0) {
      return { updated: [], notFoundIds: [] };
    }

    const db = await getPostgresDb();
    const matched = await db.select().from(users).where(inArray(users.id, uniqueIds));
    const matchedSet = new Set(matched.map((row) => row.id));
    const notFoundIds = uniqueIds.filter((id) => !matchedSet.has(id));

    const patch: Partial<{ role: string; status: string }> = {};
    if (params.role !== undefined) {
      patch.role = params.role;
    }
    if (params.status !== undefined) {
      patch.status = params.status;
    }

    if (matched.length === 0) {
      return { updated: [], notFoundIds };
    }

    const updatedRows =
      Object.keys(patch).length > 0
        ? await db.update(users).set(patch).where(inArray(users.id, Array.from(matchedSet))).returning()
        : matched;
    const byId = new Map(updatedRows.map((row) => [row.id, toUserRecord(row)]));
    const updated = uniqueIds.flatMap((id) => {
      const record = byId.get(id);
      return record ? [record] : [];
    });

    return { updated, notFoundIds };
  },
};

export const pgBillingRepository: BillingRepository = {
  async list() {
    const db = await getPostgresDb();
    const accounts = await db.select().from(billingAccounts).orderBy(asc(billingAccounts.accountId));
    const invoices = await db.select().from(billingInvoices).orderBy(desc(billingInvoices.issuedAt));
    return toBillingAccounts(accounts, invoices);
  },

  async updatePlan(accountId, plan) {
    const db = await getPostgresDb();
    const [updated] = await db
      .update(billingAccounts)
      .set({
        plan,
        monthlyAmountUsd: PLAN_PRICE_USD[plan],
      })
      .where(eq(billingAccounts.accountId, accountId))
      .returning();

    if (!updated) {
      return null;
    }
    const invoices = await db
      .select()
      .from(billingInvoices)
      .where(eq(billingInvoices.accountId, accountId))
      .orderBy(desc(billingInvoices.issuedAt));
    return toBillingAccounts([updated], invoices)[0] ?? null;
  },
};

export const pgSettingsRepository: SettingsRepository = {
  async get() {
    const db = await getPostgresDb();
    const [row] = await db
      .select()
      .from(workspaceSettings)
      .where(eq(workspaceSettings.id, 'default'))
      .limit(1);
    if (!row) {
      throw new Error('Workspace settings seed row is missing.');
    }
    return toWorkspaceSettings(row);
  },

  async update(patch) {
    const db = await getPostgresDb();
    const [updated] = await db
      .update(workspaceSettings)
      .set({
        seatLimit: patch.seatLimit,
        alertThresholdPct: patch.alertThresholdPct,
        defaultTeamsJson: JSON.stringify(patch.defaultTeams),
        updatedAt: new Date().toISOString(),
      })
      .where(eq(workspaceSettings.id, 'default'))
      .returning();
    return toWorkspaceSettings(updated!);
  },

  async recordBulkImport(params) {
    const db = await getPostgresDb();
    const now = new Date().toISOString();
    const [updated] = await db
      .update(workspaceSettings)
      .set({
        lastBulkImportJson: JSON.stringify({
          fileName: params.fileName,
          importedCount: params.importedCount,
          importedAt: now,
        }),
        updatedAt: now,
      })
      .where(eq(workspaceSettings.id, 'default'))
      .returning();
    return toWorkspaceSettings(updated!);
  },
};

export const pgAuditLogRepository: AuditLogRepository = {
  async list(options: ListAuditLogsOptions = {}): Promise<AuditLogRecord[]> {
    const db = await getPostgresDb();
    const { afterId, limit, resource, order = 'asc' } = options;

    const conditions = [];
    if (afterId !== undefined) {
      conditions.push(gt(auditLogs.id, afterId));
    }
    if (resource !== undefined) {
      conditions.push(eq(auditLogs.resource, resource));
    }

    const baseQuery = db
      .select()
      .from(auditLogs)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(order === 'desc' ? desc(auditLogs.id) : asc(auditLogs.id));

    const rows = limit !== undefined && limit > 0 ? await baseQuery.limit(limit) : await baseQuery;
    return rows.map(toAuditLogRecord);
  },

  async append(input: CreateAuditLogInput): Promise<AuditLogRecord> {
    const db = await getPostgresDb();
    const [inserted] = await db
      .insert(auditLogs)
      .values({
        event: input.event ?? 'audit',
        actor: input.actor,
        actorRole: input.actorRole ?? 'system',
        resource: input.resource,
        action: input.action,
        target: input.target,
        tone: input.tone ?? 'info',
        requestId: input.requestId ?? null,
        timestamp: input.timestamp ?? new Date().toISOString(),
      })
      .returning();

    const record = toAuditLogRecord(inserted!);
    publishAuditEvent(record);
    return record;
  },
};
