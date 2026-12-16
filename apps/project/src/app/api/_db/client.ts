import { mkdirSync } from 'node:fs';
import path from 'node:path';
import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import { count } from 'drizzle-orm';
import { drizzle as drizzlePostgres, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { drizzle as drizzleSqliteProxy, type SqliteRemoteDatabase } from 'drizzle-orm/sqlite-proxy';
import { sql as pgRawSql } from 'drizzle-orm';
import type { Sql as PostgresClient } from 'postgres';
import * as pgSchema from '@/app/api/_db/schema.pg';
import * as sqliteSchema from '@/app/api/_db/schema.sqlite';
import { INITIAL_AUDIT_LOGS } from '@/app/api/_mock/auditStore';
import { INITIAL_MOCK_BILLING_ACCOUNTS } from '@/app/api/_mock/billingStore';
import { INITIAL_MOCK_WORKSPACE_SETTINGS } from '@/app/api/_mock/settingsStore';
import { INITIAL_MOCK_USERS } from '@/app/api/_mock/usersStore';

export type StorageBackend = 'memory' | 'sqlite' | 'postgres';
export type SqliteDatabase = SqliteRemoteDatabase<typeof sqliteSchema>;
export type PostgresDatabase = PostgresJsDatabase<typeof pgSchema>;

interface SqliteEntry {
  kind: 'sqlite';
  raw: DatabaseSync;
  db: SqliteDatabase;
}

interface PostgresEntry {
  kind: 'postgres';
  raw: PostgresClient;
  db: PostgresDatabase;
}

type DbEntry = SqliteEntry | PostgresEntry;

interface DbCacheState {
  entries: Map<string, Promise<DbEntry>>;
}

const DB_STATE_KEY = '__coreConsoleDbState' as const;

const globalDbHost = globalThis as typeof globalThis & {
  [DB_STATE_KEY]?: DbCacheState;
};

function getCacheState(): DbCacheState {
  if (!globalDbHost[DB_STATE_KEY]) {
    globalDbHost[DB_STATE_KEY] = {
      entries: new Map(),
    };
  }
  return globalDbHost[DB_STATE_KEY];
}

/** Resolves storage backend from DATABASE_URL (`memory` when omitted). */
export function resolveStorageBackend(
  databaseUrl: string | undefined = process.env.DATABASE_URL,
): StorageBackend {
  const trimmed = databaseUrl?.trim();
  if (!trimmed) {
    return 'memory';
  }
  if (trimmed === ':memory:' || trimmed.startsWith('file:')) {
    return 'sqlite';
  }
  if (trimmed.startsWith('postgres://') || trimmed.startsWith('postgresql://')) {
    return 'postgres';
  }
  throw new Error(
    `Unsupported DATABASE_URL protocol "${trimmed}". Expected file:, :memory:, postgres://, or postgresql://.`,
  );
}

function resolveSqlitePath(databaseUrl: string): string {
  const trimmed = databaseUrl.trim();
  if (trimmed === ':memory:' || trimmed === 'file::memory:') {
    return ':memory:';
  }
  const withoutScheme = trimmed.startsWith('file:') ? trimmed.slice('file:'.length) : trimmed;
  if (withoutScheme === ':memory:') {
    return ':memory:';
  }
  const normalized = withoutScheme.startsWith('//')
    ? withoutScheme.replace(/^\/\/+/, '/')
    : withoutScheme;
  const absolutePath = path.isAbsolute(normalized)
    ? normalized
    : path.resolve(/*turbopackIgnore: true*/ process.cwd(), normalized);
  mkdirSync(path.dirname(absolutePath), { recursive: true });
  return absolutePath;
}

function normalizeSqliteParams(params: unknown[]): SQLInputValue[] {
  return params.map((value) => {
    if (typeof value === 'boolean') {
      return value ? 1 : 0;
    }
    if (value === undefined) {
      return null;
    }
    return value as SQLInputValue;
  });
}

const SQLITE_DDL = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL,
  status TEXT NOT NULL,
  joined_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS billing_accounts (
  account_id TEXT PRIMARY KEY NOT NULL,
  owner_display_name TEXT NOT NULL,
  billing_email TEXT NOT NULL,
  plan TEXT NOT NULL,
  monthly_amount_usd INTEGER NOT NULL,
  payment_status TEXT NOT NULL,
  next_billing_date TEXT NOT NULL,
  payment_method TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS billing_invoices (
  invoice_id TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL REFERENCES billing_accounts(account_id) ON DELETE CASCADE,
  issued_at TEXT NOT NULL,
  amount_usd INTEGER NOT NULL,
  status TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS workspace_settings (
  id TEXT PRIMARY KEY NOT NULL,
  workspace_name TEXT NOT NULL,
  seat_limit INTEGER NOT NULL,
  alert_threshold_pct INTEGER NOT NULL,
  default_teams_json TEXT NOT NULL,
  last_bulk_import_json TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
  event TEXT NOT NULL,
  actor TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  resource TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT NOT NULL,
  tone TEXT NOT NULL,
  request_id TEXT,
  timestamp TEXT NOT NULL
);
`;

const POSTGRES_DDL = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL,
    status TEXT NOT NULL,
    joined_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS billing_accounts (
    account_id TEXT PRIMARY KEY NOT NULL,
    owner_display_name TEXT NOT NULL,
    billing_email TEXT NOT NULL,
    plan TEXT NOT NULL,
    monthly_amount_usd INTEGER NOT NULL,
    payment_status TEXT NOT NULL,
    next_billing_date TEXT NOT NULL,
    payment_method TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS billing_invoices (
    invoice_id TEXT PRIMARY KEY NOT NULL,
    account_id TEXT NOT NULL REFERENCES billing_accounts(account_id) ON DELETE CASCADE,
    issued_at TEXT NOT NULL,
    amount_usd INTEGER NOT NULL,
    status TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS workspace_settings (
    id TEXT PRIMARY KEY NOT NULL,
    workspace_name TEXT NOT NULL,
    seat_limit INTEGER NOT NULL,
    alert_threshold_pct INTEGER NOT NULL,
    default_teams_json TEXT NOT NULL,
    last_bulk_import_json TEXT,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY NOT NULL,
    event TEXT NOT NULL,
    actor TEXT NOT NULL,
    actor_role TEXT NOT NULL,
    resource TEXT NOT NULL,
    action TEXT NOT NULL,
    target TEXT NOT NULL,
    tone TEXT NOT NULL,
    request_id TEXT,
    timestamp TEXT NOT NULL
  )`,
];

async function seedDatabaseIfEmpty(
  db: SqliteDatabase | PostgresDatabase,
  schema: typeof sqliteSchema | typeof pgSchema,
  dialect: 'sqlite' | 'postgres',
  rawPg?: PostgresClient,
): Promise<void> {
  const [{ total: userCount } = { total: 0 }] = await (db as SqliteDatabase)
    .select({ total: count() })
    .from(schema.users as typeof sqliteSchema.users);

  if (Number(userCount) === 0) {
    await (db as SqliteDatabase)
      .insert(schema.users as typeof sqliteSchema.users)
      .values(
        INITIAL_MOCK_USERS.map((user) => ({
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          joinedAt: user.joined_at,
        })),
      );
  }

  const [{ total: billingCount } = { total: 0 }] = await (db as SqliteDatabase)
    .select({ total: count() })
    .from(schema.billingAccounts as typeof sqliteSchema.billingAccounts);

  if (Number(billingCount) === 0) {
    await (db as SqliteDatabase)
      .insert(schema.billingAccounts as typeof sqliteSchema.billingAccounts)
      .values(
        INITIAL_MOCK_BILLING_ACCOUNTS.map((account) => ({
          accountId: account.accountId,
          ownerDisplayName: account.ownerDisplayName,
          billingEmail: account.billingEmail,
          plan: account.plan,
          monthlyAmountUsd: account.monthlyAmountUsd,
          paymentStatus: account.paymentStatus,
          nextBillingDate: account.nextBillingDate,
          paymentMethod: account.paymentMethod,
        })),
      );

    const invoiceRows = INITIAL_MOCK_BILLING_ACCOUNTS.flatMap((account) =>
      account.invoices.map((invoice) => ({
        invoiceId: invoice.invoiceId,
        accountId: account.accountId,
        issuedAt: invoice.issuedAt,
        amountUsd: invoice.amountUsd,
        status: invoice.status,
      })),
    );
    if (invoiceRows.length > 0) {
      await (db as SqliteDatabase)
        .insert(schema.billingInvoices as typeof sqliteSchema.billingInvoices)
        .values(invoiceRows);
    }
  }

  const [{ total: settingsCount } = { total: 0 }] = await (db as SqliteDatabase)
    .select({ total: count() })
    .from(schema.workspaceSettings as typeof sqliteSchema.workspaceSettings);

  if (Number(settingsCount) === 0) {
    await (db as SqliteDatabase)
      .insert(schema.workspaceSettings as typeof sqliteSchema.workspaceSettings)
      .values({
        id: 'default',
        workspaceName: INITIAL_MOCK_WORKSPACE_SETTINGS.workspaceName,
        seatLimit: INITIAL_MOCK_WORKSPACE_SETTINGS.seatLimit,
        alertThresholdPct: INITIAL_MOCK_WORKSPACE_SETTINGS.alertThresholdPct,
        defaultTeamsJson: JSON.stringify(INITIAL_MOCK_WORKSPACE_SETTINGS.defaultTeams),
        lastBulkImportJson: INITIAL_MOCK_WORKSPACE_SETTINGS.lastBulkImport
          ? JSON.stringify(INITIAL_MOCK_WORKSPACE_SETTINGS.lastBulkImport)
          : null,
        updatedAt: INITIAL_MOCK_WORKSPACE_SETTINGS.updatedAt,
      });
  }

  const [{ total: auditCount } = { total: 0 }] = await (db as SqliteDatabase)
    .select({ total: count() })
    .from(schema.auditLogs as typeof sqliteSchema.auditLogs);

  if (Number(auditCount) === 0) {
    await (db as SqliteDatabase)
      .insert(schema.auditLogs as typeof sqliteSchema.auditLogs)
      .values(
        INITIAL_AUDIT_LOGS.map((entry) => ({
          id: entry.id,
          event: entry.event,
          actor: entry.actor,
          actorRole: entry.actorRole,
          resource: entry.resource,
          action: entry.action,
          target: entry.target,
          tone: entry.tone,
          requestId: entry.requestId,
          timestamp: entry.timestamp,
        })),
      );
    if (dialect === 'postgres' && rawPg) {
      await rawPg.unsafe(
        "SELECT setval(pg_get_serial_sequence('audit_logs', 'id'), COALESCE((SELECT MAX(id) FROM audit_logs), 1))",
      );
    }
  }
}

async function initSqliteEntry(databaseUrl: string): Promise<SqliteEntry> {
  const filePath = resolveSqlitePath(databaseUrl);
  const { DatabaseSync } = await import('node:sqlite');
  const raw = new DatabaseSync(filePath);

  raw.exec('PRAGMA foreign_keys = ON;');
  raw.exec('PRAGMA busy_timeout = 5000;');
  if (filePath !== ':memory:') {
    raw.exec('PRAGMA journal_mode = WAL;');
  }
  raw.exec(SQLITE_DDL);

  const db = drizzleSqliteProxy(
    async (querySql, params, method) => {
      const stmt = raw.prepare(querySql);
      const bound = normalizeSqliteParams(params);
      if (method === 'run') {
        stmt.run(...bound);
        return { rows: [] };
      }
      stmt.setReturnArrays(true);
      if (method === 'get') {
        // drizzle-orm/sqlite-proxy mapGetResult expects clientResult.rows to be the single row array (or undefined).
        const row = stmt.get(...bound);
        return { rows: row as unknown as unknown[] };
      }
      const rows = stmt.all(...bound);
      return { rows: rows as unknown as unknown[][] };
    },
    { schema: sqliteSchema },
  );

  await seedDatabaseIfEmpty(db, sqliteSchema, 'sqlite');
  return { kind: 'sqlite', raw, db };
}

async function initPostgresEntry(databaseUrl: string): Promise<PostgresEntry> {
  const { default: postgres } = await import('postgres');
  const raw = postgres(databaseUrl, {
    max: 5,
    idle_timeout: 20,
    connect_timeout: 10,
  });

  for (const statement of POSTGRES_DDL) {
    await raw.unsafe(statement);
  }

  const db = drizzlePostgres(raw, { schema: pgSchema });
  await seedDatabaseIfEmpty(db, pgSchema, 'postgres', raw);
  return { kind: 'postgres', raw, db };
}

async function getEntry(databaseUrl: string): Promise<DbEntry> {
  const key = databaseUrl.trim();
  const cache = getCacheState().entries;
  let pending = cache.get(key);
  if (!pending) {
    const backend = resolveStorageBackend(key);
    if (backend === 'sqlite') {
      pending = initSqliteEntry(key);
    } else if (backend === 'postgres') {
      pending = initPostgresEntry(key);
    } else {
      throw new Error('Cannot open database connection when storage backend is memory.');
    }
    cache.set(key, pending);
    pending.catch(() => {
      if (cache.get(key) === pending) {
        cache.delete(key);
      }
    });
  }
  return pending;
}

/** Returns the cached & bootstrapped Drizzle SQLite instance for current DATABASE_URL. */
export async function getSqliteDb(
  databaseUrl: string | undefined = process.env.DATABASE_URL,
): Promise<SqliteDatabase> {
  const entry = await getEntry(databaseUrl ?? '');
  if (entry.kind !== 'sqlite') {
    throw new Error('Current DATABASE_URL is not configured for sqlite.');
  }
  return entry.db;
}

/** Returns the cached & bootstrapped Drizzle PostgreSQL instance for current DATABASE_URL. */
export async function getPostgresDb(
  databaseUrl: string | undefined = process.env.DATABASE_URL,
): Promise<PostgresDatabase> {
  const entry = await getEntry(databaseUrl ?? '');
  if (entry.kind !== 'postgres') {
    throw new Error('Current DATABASE_URL is not configured for postgres.');
  }
  return entry.db;
}

/** Verifies storage backend readiness (`SELECT 1` for SQLite/PostgreSQL). */
export async function checkStorageHealth(
  databaseUrl: string | undefined = process.env.DATABASE_URL,
): Promise<{ storage: StorageBackend; ok: boolean; error?: string }> {
  const storage = resolveStorageBackend(databaseUrl);
  if (storage === 'memory') {
    return { storage, ok: true };
  }

  try {
    const entry = await getEntry(databaseUrl!);
    if (entry.kind === 'sqlite') {
      entry.raw.prepare('SELECT 1').get();
    } else {
      await entry.db.execute(pgRawSql`SELECT 1`);
    }
    return { storage, ok: true };
  } catch (error) {
    return {
      storage,
      ok: false,
      error: error instanceof Error ? error.message : 'Database health check failed',
    };
  }
}

/** Closes all cached DB connections (used by persistence restart tests). */
export async function resetDbConnectionsForTests(): Promise<void> {
  const cache = getCacheState().entries;
  const entries = Array.from(cache.values());
  cache.clear();

  for (const promise of entries) {
    try {
      const entry = await promise;
      if (entry.kind === 'sqlite') {
        entry.raw.close();
      } else {
        await entry.raw.end({ timeout: 2 });
      }
    } catch {
      // Ignore failed/already-closed connections during test teardown.
    }
  }
}
