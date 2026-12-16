'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SseSubscription } from '@repo/headless/http';
import { clientRequest } from '@/shared/request/client';
import type {
  DemoAuditEvent,
  SseDemoMode,
  SseDemoStatus,
} from '@/features/product-demo/model/sseDemo.types';
import { createSseDemoService } from '@/features/product-demo/service/sseDemo.service';

export function useSseDemo() {
  const [mode, setModeState] = useState<SseDemoMode>('batch');
  const [status, setStatus] = useState<SseDemoStatus>('idle');
  const [events, setEvents] = useState<DemoAuditEvent[]>([]);
  const [lastEventId, setLastEventId] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  const subscriptionRef = useRef<SseSubscription | null>(null);
  const runTokenRef = useRef(0);
  const service = useMemo(() => createSseDemoService(clientRequest), []);

  useEffect(() => {
    return () => {
      runTokenRef.current += 1;
      subscriptionRef.current?.close();
      subscriptionRef.current = null;
    };
  }, []);

  const connect = useCallback(
    (resumeFromId?: string, targetMode: SseDemoMode = mode) => {
      runTokenRef.current += 1;
      const token = runTokenRef.current;

      subscriptionRef.current?.close();
      subscriptionRef.current = null;

      if (resumeFromId === undefined) {
        setEvents([]);
        setLastEventId(undefined);
      }

      setError(null);
      setStatus('connecting');

      subscriptionRef.current = service.subscribeAuditStream({
        lastEventId: resumeFromId,
        intervalMs: targetMode === 'batch' ? 280 : undefined,
        mode: targetMode,
        onOpen: () => {
          if (token !== runTokenRef.current) return;
          setStatus('streaming');
        },
        onEvent: (nextEvent) => {
          if (token !== runTokenRef.current) return;
          setStatus('streaming');
          setLastEventId(nextEvent.id);
          setEvents((prev) =>
            prev.some((existing) => existing.id === nextEvent.id)
              ? prev
              : [...prev, nextEvent],
          );
        },
        onError: (message) => {
          if (token !== runTokenRef.current) return;
          setError(message);
          setStatus('error');
        },
        onClose: () => {
          if (token !== runTokenRef.current) return;
          subscriptionRef.current = null;
          setStatus((prev) =>
            prev === 'connecting' || prev === 'streaming' ? 'completed' : prev,
          );
        },
      });
    },
    [mode, service],
  );

  const setMode = useCallback((nextMode: SseDemoMode) => {
    runTokenRef.current += 1;
    subscriptionRef.current?.close();
    subscriptionRef.current = null;
    setModeState(nextMode);
    setError(null);
    setStatus('idle');
  }, []);

  const start = useCallback(() => {
    connect(undefined, mode);
  }, [connect, mode]);

  const resume = useCallback(() => {
    connect(lastEventId, mode);
  }, [connect, lastEventId, mode]);

  const stop = useCallback(() => {
    runTokenRef.current += 1;
    subscriptionRef.current?.close();
    subscriptionRef.current = null;
    setStatus('stopped');
  }, []);

  const reset = useCallback(() => {
    runTokenRef.current += 1;
    subscriptionRef.current?.close();
    subscriptionRef.current = null;
    setEvents([]);
    setLastEventId(undefined);
    setError(null);
    setStatus('idle');
  }, []);

  return {
    mode,
    setMode,
    status,
    events,
    lastEventId,
    error,
    start,
    resume,
    stop,
    reset,
  };
}
