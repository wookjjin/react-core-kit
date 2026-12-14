import type { SseEvent } from './types';

export interface SseParser {
  feed: (chunk: string) => void;
  flush: () => void;
  reset: () => void;
}

/**
 * Stateful WHATWG EventSource stream parser supporting CRLF/LF/CR chunk splits,
 * multi-line data fields, event/id/retry directives, and comments.
 */
export function createSseParser(onEvent: (event: SseEvent<string>) => void): SseParser {
  let buffer = '';
  let seenFirstChunk = false;
  let pendingCr = false;

  let eventName = '';
  let dataLines: string[] = [];
  let hasData = false;
  let hasIdField = false;
  let currentId: string | undefined;
  let retryMs: number | undefined;

  const dispatchEvent = () => {
    if (!hasData) {
      eventName = '';
      retryMs = undefined;
      return;
    }

    const rawData = dataLines.join('\n');
    const event: SseEvent<string> = {
      event: eventName || 'message',
      data: rawData,
      rawData,
      ...(hasIdField && currentId !== undefined ? { id: currentId } : {}),
      ...(retryMs !== undefined ? { retry: retryMs } : {}),
    };

    eventName = '';
    dataLines = [];
    hasData = false;
    hasIdField = false;
    retryMs = undefined;

    onEvent(event);
  };

  const processLine = (line: string) => {
    if (line === '') {
      dispatchEvent();
      return;
    }

    // Comment line
    if (line.startsWith(':')) {
      return;
    }

    const colonIndex = line.indexOf(':');
    let field: string;
    let value: string;

    if (colonIndex === -1) {
      field = line;
      value = '';
    } else {
      field = line.slice(0, colonIndex);
      value = line.slice(colonIndex + 1);
      if (value.startsWith(' ')) {
        value = value.slice(1);
      }
    }

    switch (field) {
      case 'event':
        eventName = value;
        break;
      case 'data':
        dataLines.push(value);
        hasData = true;
        break;
      case 'id':
        if (!value.includes('\0')) {
          currentId = value;
          hasIdField = true;
        }
        break;
      case 'retry':
        if (/^\d+$/.test(value)) {
          const parsed = Number.parseInt(value, 10);
          if (Number.isSafeInteger(parsed) && parsed >= 0) {
            retryMs = parsed;
          }
        }
        break;
      default:
        break;
    }
  };

  const feed = (rawChunk: string) => {
    if (rawChunk.length === 0) {
      return;
    }

    let chunk = rawChunk;
    if (!seenFirstChunk) {
      seenFirstChunk = true;
      if (chunk.startsWith('\uFEFF')) {
        chunk = chunk.slice(1);
      }
    }

    if (pendingCr) {
      pendingCr = false;
      if (chunk.startsWith('\n')) {
        chunk = chunk.slice(1);
      }
    }

    if (chunk.endsWith('\r')) {
      pendingCr = true;
    }

    buffer += chunk;

    let lineStart = 0;
    for (let i = 0; i < buffer.length; i++) {
      const ch = buffer[i];
      if (ch === '\r') {
        processLine(buffer.slice(lineStart, i));
        if (buffer[i + 1] === '\n') {
          i += 1;
        }
        lineStart = i + 1;
      } else if (ch === '\n') {
        processLine(buffer.slice(lineStart, i));
        lineStart = i + 1;
      }
    }

    buffer = buffer.slice(lineStart);
  };

  const flush = () => {
    if (buffer.length > 0) {
      processLine(buffer);
      buffer = '';
    }
    if (hasData) {
      dispatchEvent();
    }
    pendingCr = false;
  };

  const reset = () => {
    buffer = '';
    seenFirstChunk = false;
    pendingCr = false;
    eventName = '';
    dataLines = [];
    hasData = false;
    hasIdField = false;
    currentId = undefined;
    retryMs = undefined;
  };

  return { feed, flush, reset };
}

/** Async generator converting a byte ReadableStream into parsed SSE events. */
export async function* parseSseStream(
  stream: ReadableStream<Uint8Array>,
  signal?: AbortSignal,
): AsyncGenerator<SseEvent<string>, void, void> {
  const reader = stream.getReader();
  const decoder = new TextDecoder('utf-8');
  const queue: SseEvent<string>[] = [];
  const parser = createSseParser((event) => {
    queue.push(event);
  });

  const onAbort = () => {
    void reader.cancel(signal?.reason).catch(() => {});
  };

  if (signal) {
    if (signal.aborted) {
      onAbort();
      throw signal.reason instanceof Error
        ? signal.reason
        : new DOMException('Aborted', 'AbortError');
    }
    signal.addEventListener('abort', onAbort, { once: true });
  }

  try {
    while (true) {
      if (signal?.aborted) {
        throw signal.reason instanceof Error
          ? signal.reason
          : new DOMException('Aborted', 'AbortError');
      }

      const { done, value } = await reader.read();
      if (done) {
        const trailing = decoder.decode();
        if (trailing) {
          parser.feed(trailing);
        }
        parser.flush();
        while (queue.length > 0) {
          const next = queue.shift()!;
          yield next;
        }
        break;
      }

      const decoded = decoder.decode(value, { stream: true });
      if (decoded) {
        parser.feed(decoded);
        while (queue.length > 0) {
          const next = queue.shift()!;
          yield next;
        }
      }
    }
  } finally {
    signal?.removeEventListener('abort', onAbort);
    try {
      await reader.cancel();
    } catch {
      // Ignore cancel errors on already closed/errored streams.
    }
    reader.releaseLock();
  }
}
