'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import type { CSSProperties, RefObject } from 'react';

export type FloatingSide = 'top' | 'bottom';
export type FloatingAlign = 'start' | 'center' | 'end';

export interface FloatingCoords {
  top: number;
  left: number;
  side: FloatingSide;
  minWidth?: number;
}

export interface ComputeFloatingPositionParams {
  anchorRect: DOMRect;
  contentWidth: number;
  contentHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  side: FloatingSide;
  align: FloatingAlign;
  sideOffset: number;
  viewportPadding?: number;
  matchAnchorWidth?: boolean;
}

export interface UseFloatingPositionOptions {
  enabled: boolean;
  anchorRef: RefObject<HTMLElement | null>;
  fallbackAnchorRef?: RefObject<HTMLElement | null>;
  contentRef: RefObject<HTMLElement | null>;
  side?: FloatingSide;
  align?: FloatingAlign;
  sideOffset?: number;
  viewportPadding?: number;
  matchAnchorWidth?: boolean;
}

export interface UseFloatingPositionReturn {
  top: number;
  left: number;
  side: FloatingSide;
  minWidth: number | undefined;
  style: CSSProperties;
  update: () => void;
}

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/** Computes viewport-clamped floating coordinates with automatic vertical flip. */
export function computeFloatingPosition(
  params: ComputeFloatingPositionParams,
): FloatingCoords {
  const {
    anchorRect,
    contentWidth,
    contentHeight,
    viewportWidth,
    viewportHeight,
    side: preferredSide,
    align,
    sideOffset,
    viewportPadding = 8,
    matchAnchorWidth = false,
  } = params;

  const spaceBelow = viewportHeight - anchorRect.bottom;
  const spaceAbove = anchorRect.top;

  let side: FloatingSide = preferredSide;
  if (
    preferredSide === 'bottom' &&
    contentHeight > 0 &&
    spaceBelow < contentHeight + sideOffset &&
    spaceAbove > spaceBelow
  ) {
    side = 'top';
  } else if (
    preferredSide === 'top' &&
    contentHeight > 0 &&
    spaceAbove < contentHeight + sideOffset &&
    spaceBelow > spaceAbove
  ) {
    side = 'bottom';
  }

  const top =
    side === 'top'
      ? Math.max(viewportPadding, anchorRect.top - contentHeight - sideOffset)
      : anchorRect.bottom + sideOffset;

  const effectiveWidth = matchAnchorWidth
    ? Math.max(contentWidth, anchorRect.width)
    : contentWidth;

  let rawLeft = anchorRect.left;
  if (align === 'end') {
    rawLeft = anchorRect.right - effectiveWidth;
  } else if (align === 'center') {
    rawLeft = anchorRect.left + anchorRect.width / 2 - effectiveWidth / 2;
  }

  const maxLeft = Math.max(
    viewportPadding,
    viewportWidth - effectiveWidth - viewportPadding,
  );
  const left = Math.min(Math.max(viewportPadding, rawLeft), maxLeft);
  const minWidth =
    matchAnchorWidth && anchorRect.width > 0 ? anchorRect.width : undefined;

  return { top, left, side, minWidth };
}

/** Measures anchor/content geometry and keeps fixed floating coordinates synced on resize, scroll, and DOM size changes. */
export function useFloatingPosition({
  enabled,
  anchorRef,
  fallbackAnchorRef,
  contentRef,
  side = 'bottom',
  align = 'start',
  sideOffset = 6,
  viewportPadding = 8,
  matchAnchorWidth = false,
}: UseFloatingPositionOptions): UseFloatingPositionReturn {
  const [coords, setCoords] = useState<FloatingCoords>(() => ({
    top: 0,
    left: viewportPadding,
    side,
    minWidth: undefined,
  }));

  const update = useCallback(() => {
    if (typeof window === 'undefined') return;

    const anchorEl = anchorRef.current ?? fallbackAnchorRef?.current;
    if (!anchorEl) return;

    const anchorRect = anchorEl.getBoundingClientRect();
    const contentEl = contentRef.current;
    const contentWidth = contentEl?.offsetWidth ?? (matchAnchorWidth ? anchorRect.width : 0);
    const contentHeight = contentEl?.offsetHeight ?? 0;

    const next = computeFloatingPosition({
      anchorRect,
      contentWidth,
      contentHeight,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      side,
      align,
      sideOffset,
      viewportPadding,
      matchAnchorWidth,
    });

    setCoords((prev) => {
      if (
        prev.top === next.top &&
        prev.left === next.left &&
        prev.side === next.side &&
        prev.minWidth === next.minWidth
      ) {
        return prev;
      }
      return next;
    });
  }, [
    align,
    anchorRef,
    contentRef,
    fallbackAnchorRef,
    matchAnchorWidth,
    side,
    sideOffset,
    viewportPadding,
  ]);

  useIsomorphicLayoutEffect(() => {
    if (!enabled) return;

    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, { capture: true, passive: true });

    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(update);
      const anchorEl = anchorRef.current ?? fallbackAnchorRef?.current;
      const contentEl = contentRef.current;
      if (anchorEl) {
        observer.observe(anchorEl);
      }
      if (contentEl && contentEl !== anchorEl) {
        observer.observe(contentEl);
      }
    }

    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, { capture: true });
      observer?.disconnect();
    };
  }, [anchorRef, contentRef, enabled, fallbackAnchorRef, update]);

  const style = useMemo<CSSProperties>(
    () => ({
      position: 'fixed',
      top: coords.top,
      left: coords.left,
      ...(coords.minWidth !== undefined ? { minWidth: coords.minWidth } : {}),
    }),
    [coords.left, coords.minWidth, coords.top],
  );

  return {
    top: coords.top,
    left: coords.left,
    side: coords.side,
    minWidth: coords.minWidth,
    style,
    update,
  };
}
