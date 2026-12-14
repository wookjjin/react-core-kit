import type { SseClientInterface, SseEvent, SseSubscription } from '@repo/headless/http';
import type { DemoAuditEventDto } from '@/features/product-demo/model/sseDemo.types';

export interface SubscribeDemoEventsParams {
  lastEventId?: string;
  intervalMs?: number;
  onOpen?: () => void;
  onEvent: (event: SseEvent<DemoAuditEventDto>) => void;
  onError?: (error: unknown) => void;
  onClose?: () => void;
}

/** Pure DI factory subscribing to /api/demo/events over Fetch SSE. */
export function createSseDemoApi(http: SseClientInterface) {
  return {
    subscribeEvents({
      lastEventId,
      intervalMs,
      onOpen,
      onEvent,
      onError,
      onClose,
    }: SubscribeDemoEventsParams): SseSubscription {
      return http.subscribeSse<DemoAuditEventDto>('/demo/events', {
        params: intervalMs !== undefined ? { intervalMs } : undefined,
        lastEventId,
        parseJson: true,
        onOpen: onOpen ? () => onOpen() : undefined,
        onEvent,
        onError,
        onClose,
      });
    },
  };
}
