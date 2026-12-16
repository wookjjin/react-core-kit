import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  role: text('role').notNull(),
  status: text('status').notNull(),
  joinedAt: text('joined_at').notNull(),
});

export const billingAccounts = sqliteTable('billing_accounts', {
  accountId: text('account_id').primaryKey(),
  ownerDisplayName: text('owner_display_name').notNull(),
  billingEmail: text('billing_email').notNull(),
  plan: text('plan').notNull(),
  monthlyAmountUsd: integer('monthly_amount_usd').notNull(),
  paymentStatus: text('payment_status').notNull(),
  nextBillingDate: text('next_billing_date').notNull(),
  paymentMethod: text('payment_method').notNull(),
});

export const billingInvoices = sqliteTable('billing_invoices', {
  invoiceId: text('invoice_id').primaryKey(),
  accountId: text('account_id')
    .notNull()
    .references(() => billingAccounts.accountId, { onDelete: 'cascade' }),
  issuedAt: text('issued_at').notNull(),
  amountUsd: integer('amount_usd').notNull(),
  status: text('status').notNull(),
});

export const workspaceSettings = sqliteTable('workspace_settings', {
  id: text('id').primaryKey(),
  workspaceName: text('workspace_name').notNull(),
  seatLimit: integer('seat_limit').notNull(),
  alertThresholdPct: integer('alert_threshold_pct').notNull(),
  defaultTeamsJson: text('default_teams_json').notNull(),
  lastBulkImportJson: text('last_bulk_import_json'),
  updatedAt: text('updated_at').notNull(),
});

export const auditLogs = sqliteTable('audit_logs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  event: text('event').notNull(),
  actor: text('actor').notNull(),
  actorRole: text('actor_role').notNull(),
  resource: text('resource').notNull(),
  action: text('action').notNull(),
  target: text('target').notNull(),
  tone: text('tone').notNull(),
  requestId: text('request_id'),
  timestamp: text('timestamp').notNull(),
});
