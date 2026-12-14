import { describe, expect, it, vi } from 'vitest';
import { HttpError, type SseClientInterface, type SseSubscription } from '@repo/headless/http';
import type { DemoAuditEventDto } from '@/features/product-demo/model/sseDemo.types';
import { createSseDemoService, toDemoAuditEvent } from './sseDemo.service';

describe('sseDemo.service', () => {
  it('maps DemoAuditEventDto payloads and forwards Last-Event-ID to SSE client', () => {
    const fakeSubscription: SseSubscription = {
      close: vi.fn(),
      closed: false,
      done: Promise.resolve(),
    };

    const subscribeSse = vi.fn((_path, config) => {
      config.onOpen?.(new Response(null, { status: 200 }));
      config.onEvent({
        id: '2',
        event: 'audit',
        rawData: '{}',
        data: {
          id: 2,
          event: 'audit',
          actor: '박지우',
          action: '역할 변경: 일반 멤버 → 매니저',
          target: 'usr_3',
          tone: 'primary',
          timestamp: '2026-12-14T15:00:02.000Z',
        } satisfies DemoAuditEventDto,
      });
      config.onClose?.();
      return fakeSubscription;
    });

    const sseClient: SseClientInterface = {
      sse: vi.fn() as unknown as SseClientInterface['sse'],
      subscribeSse,
    };

    const onEvent = vi.fn();
    const onOpen = vi.fn();
    const onClose = vi.fn();

    const service = createSseDemoService(sseClient);
    service.subscribeAuditStream({
      lastEventId: '1',
      intervalMs: 120,
      onOpen,
      onEvent,
      onClose,
    });

    expect(subscribeSse).toHaveBeenCalledWith(
      '/demo/events',
      expect.objectContaining({
        lastEventId: '1',
        params: { intervalMs: 120 },
        parseJson: true,
      }),
    );
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onEvent).toHaveBeenCalledWith({
      id: '2',
      eventType: 'audit',
      eventLabel: '감사',
      actor: '박지우',
      action: '역할 변경: 일반 멤버 → 매니저',
      target: 'usr_3',
      tone: 'neutral',
      timeLabel: '15:00:02',
    });
  });

  it('normalizes HttpError messages and complete event labels', () => {
    const mapped = toDemoAuditEvent({
      id: '5',
      event: 'complete',
      rawData: '{}',
      data: {
        id: 5,
        event: 'complete',
        actor: 'Core Console',
        action: '배치 완료',
        target: '총 5건 수신',
        tone: 'success',
        timestamp: '2026-12-14T15:00:05.000Z',
      },
    });

    expect(mapped).toMatchObject({
      id: '5',
      eventType: 'complete',
      eventLabel: '완료',
      tone: 'success',
      timeLabel: '15:00:05',
    });

    const onError = vi.fn();
    const sseClient: SseClientInterface = {
      sse: vi.fn() as unknown as SseClientInterface['sse'],
      subscribeSse: vi.fn((_path, config) => {
        config.onError?.(
          new HttpError({
            status: 503,
            statusText: 'Service Unavailable',
            url: '/api/demo/events',
            body: null,
          }),
        );
        return { close: vi.fn(), closed: true, done: Promise.resolve() };
      }),
    };

    createSseDemoService(sseClient).subscribeAuditStream({
      onEvent: vi.fn(),
      onError,
    });

    expect(onError).toHaveBeenCalledWith('스트림 연결에 실패했습니다. (HTTP 503)');
  });
});
