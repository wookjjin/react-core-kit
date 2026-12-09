'use client';

import type { Ref, RefCallback } from 'react';

/** Assigns a DOM node or instance to either a callback ref or an object ref. */
export function assignRef<T>(ref: Ref<T> | undefined, value: T | null): void {
  if (!ref) return;
  if (typeof ref === 'function') {
    ref(value);
  } else {
    (ref as { current: T | null }).current = value;
  }
}

/** Composes multiple React refs (callback or RefObject) into a single callback ref. */
export function composeRefs<T>(...refs: Array<Ref<T> | undefined>): RefCallback<T> {
  return (node: T | null) => {
    const cleanups: Array<() => void> = [];

    for (const ref of refs) {
      if (!ref) continue;
      if (typeof ref === 'function') {
        const maybeCleanup = ref(node);
        if (typeof maybeCleanup === 'function') {
          cleanups.push(maybeCleanup);
        }
      } else {
        (ref as { current: T | null }).current = node;
      }
    }

    if (cleanups.length > 0) {
      return () => {
        for (const cleanup of cleanups) {
          cleanup();
        }
      };
    }

    return undefined;
  };
}
