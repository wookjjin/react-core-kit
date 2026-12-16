import type { AuditLogRecord } from '@/app/api/_mock/auditStore';

export type AuditEventListener = (record: AuditLogRecord) => void;

const BUS_KEY = '__coreConsoleAuditBus' as const;

const globalBusHost = globalThis as typeof globalThis & {
  [BUS_KEY]?: Set<AuditEventListener>;
};

function getListeners(): Set<AuditEventListener> {
  if (!globalBusHost[BUS_KEY]) {
    globalBusHost[BUS_KEY] = new Set();
  }
  return globalBusHost[BUS_KEY];
}

/** Broadcasts a newly persisted audit log entry to active live SSE subscribers. */
export function publishAuditEvent(record: AuditLogRecord): void {
  for (const listener of Array.from(getListeners())) {
    try {
      listener(record);
    } catch {
      // Isolate individual broken stream subscribers.
    }
  }
}

/** Subscribes to newly appended audit events and returns an unsubscribe cleanup callback. */
export function subscribeAuditEvents(listener: AuditEventListener): () => void {
  const listeners = getListeners();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getAuditSubscriberCountForTests(): number {
  return getListeners().size;
}
