import { HttpError, type SseClientInterface, type SseEvent, type SseSubscription } from '@repo/headless/http';
import { createSseDemoApi } from '@/features/product-demo/api/sseDemo.api';
import type {
  DemoAuditEvent,
  DemoAuditEventDto,
  DemoAuditTone,
  SseDemoMode,
} from '@/features/product-demo/model/sseDemo.types';

function normalizeTone(rawTone: string): DemoAuditTone {
  switch (rawTone) {
    case 'success':
      return 'success';
    case 'warning':
      return 'warning';
    case 'danger':
      return 'danger';
    default:
      return 'neutral';
  }
}

function formatTimeLabel(iso: string): string {
  const match = /T(\d{2}:\d{2}:\d{2})/.exec(iso);
  if (match) {
    return match[1]!;
  }
  return iso || '--:--:--';
}

export function toDemoAuditEvent(
  sseEvent: SseEvent<DemoAuditEventDto>,
): DemoAuditEvent {
  const dto = sseEvent.data;
  const eventType = dto.event === 'complete' || sseEvent.event === 'complete'
    ? 'complete'
    : 'audit';

  return {
    id: sseEvent.id ?? String(dto.id),
    eventType,
    eventLabel: eventType === 'complete' ? '완료' : '감사',
    actor: dto.actor || '시스템',
    action: dto.action || '-',
    target: dto.target || '-',
    tone: normalizeTone(dto.tone),
    timeLabel: formatTimeLabel(dto.timestamp),
  };
}

export function extractSseErrorMessage(error: unknown): string {
  if (error instanceof HttpError) {
    return `스트림 연결에 실패했습니다. (HTTP ${error.status})`;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return '실시간 스트림 수신 중 오류가 발생했습니다.';
}

export interface SubscribeAuditStreamParams {
  lastEventId?: string;
  intervalMs?: number;
  mode?: SseDemoMode;
  onOpen?: () => void;
  onEvent: (event: DemoAuditEvent) => void;
  onError?: (message: string) => void;
  onClose?: () => void;
}

/** Pure domain service converting SSE DTO payloads into Core Console audit events. */
export function createSseDemoService(http: SseClientInterface) {
  const api = createSseDemoApi(http);

  return {
    subscribeAuditStream({
      lastEventId,
      intervalMs,
      mode,
      onOpen,
      onEvent,
      onError,
      onClose,
    }: SubscribeAuditStreamParams): SseSubscription {
      return api.subscribeEvents({
        lastEventId,
        intervalMs,
        mode,
        onOpen,
        onEvent: (rawEvent) => {
          onEvent(toDemoAuditEvent(rawEvent));
        },
        onError: onError
          ? (error) => {
              onError(extractSseErrorMessage(error));
            }
          : undefined,
        onClose,
      });
    },
  };
}
