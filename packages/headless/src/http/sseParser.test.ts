// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createSseParser, parseSseStream } from './sseParser';
import type { SseEvent } from './types';

function streamFromChunks(chunks: ReadonlyArray<Uint8Array | string>): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(typeof chunk === 'string' ? encoder.encode(chunk) : chunk);
      }
      controller.close();
    },
  });
}

describe('sseParser', () => {
  it('parses multi-line data, event, id, retry, comments, and CRLF chunk splits', () => {
    const events: Array<SseEvent<string>> = [];
    const parser = createSseParser((event) => {
      events.push(event);
    });

    parser.feed('\uFEFF: heartbeat comment\r');
    parser.feed('\nevent: audit\r\nid: 42\r\nretry: 1500\r\n');
    parser.feed('data: first line\r\ndata: second line\r');
    parser.feed('\r\n');

    // Empty id or NUL id should be ignored when containing NUL
    parser.feed('id: bad\0id\ndata: payload\n\n');

    expect(events).toEqual([
      {
        event: 'audit',
        data: 'first line\nsecond line',
        rawData: 'first line\nsecond line',
        id: '42',
        retry: 1500,
      },
      {
        event: 'message',
        data: 'payload',
        rawData: 'payload',
      },
    ]);
  });

  it('decodes multi-byte Korean UTF-8 characters split across ReadableStream chunks', async () => {
    const encoder = new TextEncoder();
    const bytes = encoder.encode('event: audit\ndata: 안녕하세요 Core Console\n\n');
    // Split directly inside a 3-byte UTF-8 Hangul sequence
    const splitAt = 21;
    const stream = streamFromChunks([bytes.slice(0, splitAt), bytes.slice(splitAt)]);

    const received: Array<SseEvent<string>> = [];
    for await (const event of parseSseStream(stream)) {
      received.push(event);
    }

    expect(received).toEqual([
      {
        event: 'audit',
        data: '안녕하세요 Core Console',
        rawData: '안녕하세요 Core Console',
      },
    ]);
  });
});
