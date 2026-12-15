'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { RefObject } from 'react';

export interface UseVirtualListOptions {
  count: number;
  itemHeight: number;
  overscan?: number;
  scrollElementRef: RefObject<HTMLElement | null>;
  fallbackViewportHeight?: number;
}

export interface VirtualItem {
  index: number;
  start: number;
  size: number;
}

export interface UseVirtualListReturn {
  virtualItems: ReadonlyArray<VirtualItem>;
  totalSize: number;
  startIndex: number;
  endIndex: number;
  paddingStart: number;
  paddingEnd: number;
  scrollToIndex: (index: number, align?: 'start' | 'center' | 'end') => void;
}

/** Headless O(1) fixed-height virtual windowing hook for large lists and tables. */
export function useVirtualList({
  count,
  itemHeight,
  overscan = 4,
  scrollElementRef,
  fallbackViewportHeight = 400,
}: UseVirtualListOptions): UseVirtualListReturn {
  const safeCount = Math.max(0, Math.floor(count));
  const safeItemHeight = Math.max(1, itemHeight);
  const safeOverscan = Math.max(0, Math.floor(overscan));
  const safeFallbackHeight = Math.max(1, fallbackViewportHeight);

  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(safeFallbackHeight);

  useEffect(() => {
    const element = scrollElementRef.current;
    if (!element || safeCount === 0) {
      return;
    }

    const syncMetrics = () => {
      const nextHeight = element.clientHeight > 0 ? element.clientHeight : safeFallbackHeight;
      setViewportHeight((prev) => (prev === nextHeight ? prev : nextHeight));
      setScrollTop((prev) => (prev === element.scrollTop ? prev : element.scrollTop));
    };

    syncMetrics();

    let frameId: number | null = null;
    const handleScroll = () => {
      if (typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') {
        syncMetrics();
        return;
      }
      if (frameId !== null) return;
      frameId = window.requestAnimationFrame(() => {
        frameId = null;
        const nextTop = element.scrollTop;
        setScrollTop((prev) => (prev === nextTop ? prev : nextTop));
      });
    };

    element.addEventListener('scroll', handleScroll, { passive: true });

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        syncMetrics();
      });
      observer.observe(element);
    }

    return () => {
      element.removeEventListener('scroll', handleScroll);
      if (frameId !== null && typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(frameId);
      }
      observer?.disconnect();
    };
  }, [safeCount, safeFallbackHeight, scrollElementRef]);

  const totalSize = safeCount * safeItemHeight;

  const range = useMemo(() => {
    if (safeCount === 0) {
      return {
        startIndex: 0,
        endIndex: -1,
        paddingStart: 0,
        paddingEnd: 0,
        virtualItems: [] as VirtualItem[],
      };
    }

    const clampedScrollTop = Math.max(0, Math.min(scrollTop, Math.max(0, totalSize - viewportHeight)));
    const rawStart = Math.floor(clampedScrollTop / safeItemHeight);
    const visibleCount = Math.max(1, Math.ceil(viewportHeight / safeItemHeight));

    const startIndex = Math.max(0, rawStart - safeOverscan);
    const endIndex = Math.min(safeCount - 1, rawStart + visibleCount + safeOverscan - 1);

    const virtualItems: VirtualItem[] = [];
    for (let index = startIndex; index <= endIndex; index += 1) {
      virtualItems.push({
        index,
        start: index * safeItemHeight,
        size: safeItemHeight,
      });
    }

    const paddingStart = startIndex * safeItemHeight;
    const paddingEnd = Math.max(0, totalSize - (endIndex + 1) * safeItemHeight);

    return {
      startIndex,
      endIndex,
      paddingStart,
      paddingEnd,
      virtualItems,
    };
  }, [safeCount, safeItemHeight, safeOverscan, scrollTop, totalSize, viewportHeight]);

  const scrollToIndex = useCallback(
    (index: number, align: 'start' | 'center' | 'end' = 'start') => {
      const element = scrollElementRef.current;
      if (!element || safeCount === 0) return;

      const clampedIndex = Math.max(0, Math.min(safeCount - 1, Math.floor(index)));
      const itemStart = clampedIndex * safeItemHeight;
      const itemEnd = itemStart + safeItemHeight;
      const measuredHeight = element.clientHeight > 0 ? element.clientHeight : viewportHeight;

      let nextScrollTop = itemStart;
      if (align === 'center') {
        nextScrollTop = itemStart - (measuredHeight - safeItemHeight) / 2;
      } else if (align === 'end') {
        nextScrollTop = itemEnd - measuredHeight;
      }

      const maxScroll = Math.max(0, totalSize - measuredHeight);
      const target = Math.max(0, Math.min(maxScroll, nextScrollTop));
      element.scrollTop = target;
      setScrollTop(target);
    },
    [safeCount, safeItemHeight, scrollElementRef, totalSize, viewportHeight],
  );

  return {
    virtualItems: range.virtualItems,
    totalSize,
    startIndex: range.startIndex,
    endIndex: range.endIndex,
    paddingStart: range.paddingStart,
    paddingEnd: range.paddingEnd,
    scrollToIndex,
  };
}
