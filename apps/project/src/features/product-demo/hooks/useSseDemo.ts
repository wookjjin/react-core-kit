'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SseSubscription } from '@repo/headless/http';
import { clientRequest } from '@/shared/request/client';
import type { DemoAuditEvent, SseDemoStatus } from '@/features/product-demo/model/sseDemo.types';
import { createSseDemoService } from '@/features/product-demo/service/sseDemo.service';

export function useSseDemo() {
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
    (resumeFromId?: string) => {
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
        intervalMs: 280,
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
    [service],
  );

  const start = useCallback(() => {
    connect(undefined);
  }, [connect]);

  const resume = useCallback(() => {
    connect(lastEventId);
  }, [connect, lastEventId]);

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
