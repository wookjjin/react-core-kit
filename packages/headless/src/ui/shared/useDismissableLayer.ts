'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import type { RefObject } from 'react';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const EMPTY_IGNORE_REFS: ReadonlyArray<RefObject<HTMLElement | null>> = [];
const activeLayerStack: symbol[] = [];

export interface UseDismissableLayerOptions {
  enabled: boolean;
  containerRef: RefObject<HTMLElement | null>;
  ignoreRefs?: ReadonlyArray<RefObject<HTMLElement | null>>;
  onDismiss: () => void;
  onPointerDownOutside?: (event: PointerEvent) => void;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
}

/** Dismisses only the topmost active overlay layer on outside pointerdown or Escape key press. */
export function useDismissableLayer({
  enabled,
  containerRef,
  ignoreRefs = EMPTY_IGNORE_REFS,
  onDismiss,
  onPointerDownOutside,
  onEscapeKeyDown,
}: UseDismissableLayerOptions): void {
  const callbacksRef = useRef({
    onDismiss,
    onPointerDownOutside,
    onEscapeKeyDown,
  });

  useIsomorphicLayoutEffect(() => {
    callbacksRef.current = {
      onDismiss,
      onPointerDownOutside,
      onEscapeKeyDown,
    };
  }, [onDismiss, onEscapeKeyDown, onPointerDownOutside]);

  useEffect(() => {
    if (!enabled) return;

    const layerId = Symbol('dismissable-layer');
    activeLayerStack.push(layerId);

    const isTopmostLayer = () =>
      activeLayerStack[activeLayerStack.length - 1] === layerId;

    const handlePointerDown = (event: PointerEvent) => {
      if (!isTopmostLayer()) return;

      const target = event.target;
      if (!(target instanceof Node)) return;

      const container = containerRef.current;
      if (container && container.contains(target)) return;

      for (const ignoreRef of ignoreRefs) {
        if (ignoreRef.current?.contains(target)) return;
      }

      callbacksRef.current.onPointerDownOutside?.(event);
      if (!event.defaultPrevented) {
        callbacksRef.current.onDismiss();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isTopmostLayer()) return;
      if (event.key !== 'Escape') return;

      callbacksRef.current.onEscapeKeyDown?.(event);
      if (!event.defaultPrevented) {
        callbacksRef.current.onDismiss();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      const idx = activeLayerStack.lastIndexOf(layerId);
      if (idx !== -1) {
        activeLayerStack.splice(idx, 1);
      }
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [containerRef, enabled, ignoreRefs]);
}
