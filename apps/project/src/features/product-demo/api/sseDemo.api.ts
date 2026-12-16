import type { SseClientInterface, SseEvent, SseSubscription } from '@repo/headless/http';
import type { DemoAuditEventDto, SseDemoMode } from '@/features/product-demo/model/sseDemo.types';

export interface SubscribeDemoEventsParams {
  lastEventId?: string;
  intervalMs?: number;
  mode?: SseDemoMode;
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
      mode,
      onOpen,
      onEvent,
      onError,
      onClose,
    }: SubscribeDemoEventsParams): SseSubscription {
      const queryParams: Record<string, string | number> = {};
      if (intervalMs !== undefined) {
        queryParams.intervalMs = intervalMs;
      }
      if (mode === 'live') {
        queryParams.mode = 'live';
      }

      return http.subscribeSse<DemoAuditEventDto>('/demo/events', {
        params: Object.keys(queryParams).length > 0 ? queryParams : undefined,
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
