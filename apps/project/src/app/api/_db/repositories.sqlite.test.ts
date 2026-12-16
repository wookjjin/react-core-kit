import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { checkStorageHealth, resetDbConnectionsForTests, resolveStorageBackend } from './client';
import {
  auditLogRepository,
  billingRepository,
  settingsRepository,
  userRepository,
} from '@/app/api/_lib/repositories';

describe('Drizzle SQLite Persistence & Storage Resolution', () => {
  const originalDatabaseUrl = process.env.DATABASE_URL;
  const tempDirs: string[] = [];

  afterEach(async () => {
    await resetDbConnectionsForTests();
    if (originalDatabaseUrl === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = originalDatabaseUrl;
    }
    while (tempDirs.length > 0) {
      const dir = tempDirs.pop()!;
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('resolves storage backend from DATABASE_URL and rejects unsupported schemes', () => {
    expect(resolveStorageBackend(undefined)).toBe('memory');
    expect(resolveStorageBackend('')).toBe('memory');
    expect(resolveStorageBackend('file::memory:')).toBe('sqlite');
    expect(resolveStorageBackend('file:./data/app.db')).toBe('sqlite');
    expect(resolveStorageBackend('postgres://user:pass@localhost:5432/db')).toBe('postgres');
    expect(resolveStorageBackend('postgresql://user:pass@localhost:5432/db')).toBe('postgres');
    expect(() => resolveStorageBackend('mysql://localhost/db')).toThrow(/Unsupported DATABASE_URL/);
  });

  it('seeds idempotently and persists mutations across SQLite close and reopen', async () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'core-console-db-'));
    tempDirs.push(dir);
    const dbFile = path.join(dir, 'test.db');
    process.env.DATABASE_URL = `file:${dbFile}`;

    // Verify readiness & seed data
    const health = await checkStorageHealth();
    expect(health).toEqual({ storage: 'sqlite', ok: true });

    const initialUsers = await userRepository.list();
    expect(initialUsers).toHaveLength(3);
    expect((await userRepository.findByEmail('SEOYEON.KIM@example.com'))?.id).toBe('usr_1');

    // Mutate users, billing, settings, and audit logs
    const createdUser = await userRepository.create({
      name: '한유진',
      email: 'yujin.han@example.com',
      role: 'manager',
    });
    expect(createdUser.id).toBe('usr_4');
    expect(createdUser.status).toBe('invited');

    await userRepository.updateRole('usr_3', 'admin');
    await userRepository.updateStatus('usr_3', 'active');
    const bulkResult = await userRepository.bulkUpdate({
      ids: ['usr_2', 'usr_999'],
      status: 'suspended',
    });
    expect(bulkResult.updated.map((u) => u.id)).toEqual(['usr_2']);
    expect(bulkResult.notFoundIds).toEqual(['usr_999']);

    const updatedAccount = await billingRepository.updatePlan('bil_102', 'Enterprise');
    expect(updatedAccount?.plan).toBe('Enterprise');
    expect(updatedAccount?.monthlyAmountUsd).toBe(490);

    await settingsRepository.update({
      seatLimit: 45,
      alertThresholdPct: 90,
      defaultTeams: ['platform', 'security'],
    });
    await settingsRepository.recordBulkImport({
      fileName: 'spring-cohort.csv',
      importedCount: 12,
    });

    const appendedAudit = await auditLogRepository.append({
      actor: '김서연',
      actorRole: 'admin',
      resource: 'users',
      action: '신규 멤버 초대 (manager)',
      target: createdUser.email,
      tone: 'success',
      requestId: 'req-sqlite-test',
    });
    expect(appendedAudit.id).toBeGreaterThan(5);

    // Close DB handles and reopen the same SQLite file to verify persistence across restarts
    await resetDbConnectionsForTests();

    const reopenedUsers = await userRepository.list();
    expect(reopenedUsers.find((u) => u.id === 'usr_4')?.email).toBe('yujin.han@example.com');
    expect(reopenedUsers.find((u) => u.id === 'usr_3')).toMatchObject({
      role: 'admin',
      status: 'active',
    });
    expect(reopenedUsers.find((u) => u.id === 'usr_2')?.status).toBe('suspended');

    const reopenedBilling = await billingRepository.list();
    expect(reopenedBilling.find((b) => b.accountId === 'bil_102')).toMatchObject({
      plan: 'Enterprise',
      monthlyAmountUsd: 490,
    });

    const reopenedSettings = await settingsRepository.get();
    expect(reopenedSettings.seatLimit).toBe(45);
    expect(reopenedSettings.defaultTeams).toEqual(['platform', 'security']);
    expect(reopenedSettings.lastBulkImport?.fileName).toBe('spring-cohort.csv');

    const latestAudits = await auditLogRepository.list({
      resource: 'users',
      order: 'desc',
      limit: 1,
    });
    expect(latestAudits[0]).toMatchObject({
      id: appendedAudit.id,
      actor: '김서연',
      requestId: 'req-sqlite-test',
    });
  });
});
