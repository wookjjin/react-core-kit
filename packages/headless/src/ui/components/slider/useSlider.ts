'use client';

import { useCallback, useEffect, useRef } from 'react';
import type { CSSProperties, HTMLAttributes, KeyboardEvent, PointerEvent } from 'react';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { useControllableState } from '@headless/ui/shared/useControllableState';
import { useOptionalFieldContext } from '@headless/ui/components/field/Field';
import type { UseSliderOptions, UseSliderReturn } from './slider.types';

export function clampAndStep(raw: number, min: number, max: number, step: number): number {
  const safeMin = Number.isFinite(min) ? min : 0;
  const safeMax = Number.isFinite(max) && max > safeMin ? max : safeMin + 100;
  const safeStep = Number.isFinite(step) && step > 0 ? step : 1;

  const clamped = Math.min(Math.max(raw, safeMin), safeMax);
  const steps = Math.round((clamped - safeMin) / safeStep);
  const precision = String(safeStep).split('.')[1]?.length ?? 0;
  const stepped = Number((safeMin + steps * safeStep).toFixed(precision));
  return Math.min(Math.max(stepped, safeMin), safeMax);
}

/**
 * Headless Slider hook providing pointer drag tracking, Arrow/PageUp/PageDown/Home/End
 * keyboard navigation, Field integration, and `role="slider"` ARIA contracts.
 */
export function useSlider({
  value: valueProp,
  defaultValue,
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step = 1,
  largeStep,
  disabled: disabledProp,
  invalid: invalidProp,
  ariaLabel,
  ariaValueText,
}: UseSliderOptions = {}): UseSliderReturn {
  const field = useOptionalFieldContext();
  const disabled = Boolean(disabledProp ?? field?.disabled ?? false);
  const invalid = Boolean(invalidProp ?? field?.invalid ?? false);
  const resolvedLargeStep = largeStep ?? step * 10;

  const trackRef = useRef<HTMLDivElement | null>(null);
  const thumbRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const latestValueRef = useRef(0);

  const [rawValue, setRawValue] = useControllableState<number>({
    prop: valueProp,
    defaultProp: defaultValue ?? min,
    onChange: onValueChange,
  });

  const value = clampAndStep(rawValue, min, max, step);
  latestValueRef.current = value;

  const span = max > min ? max - min : 1;
  const percent = ((value - min) / span) * 100;

  const setValue = useCallback(
    (next: number) => {
      if (disabled) return;
      const stepped = clampAndStep(next, min, max, step);
      latestValueRef.current = stepped;
      setRawValue(stepped);
    },
    [disabled, max, min, setRawValue, step],
  );

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const track = trackRef.current;
      if (!track) return 0;
      const rect = track.getBoundingClientRect();
      if (rect.width <= 0) return latestValueRef.current;
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      const computed = clampAndStep(min + ratio * (max - min), min, max, step);
      latestValueRef.current = computed;
      setRawValue(computed);
      return computed;
    },
    [max, min, setRawValue, step],
  );

  useEffect(() => {
    const handlePointerMove = (event: globalThis.PointerEvent) => {
      if (!draggingRef.current || disabled) return;
      updateFromClientX(event.clientX);
    };

    const handlePointerUp = () => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      onValueCommit?.(latestValueRef.current);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [disabled, onValueCommit, updateFromClientX]);

  const getTrackProps = useCallback(
    (userProps: HTMLAttributes<HTMLDivElement> = {}) => ({
      ...userProps,
      'data-disabled': disabled ? ('' as const) : undefined,
      'data-invalid': invalid ? ('' as const) : undefined,
      onPointerDown: composeEventHandlers(
        userProps.onPointerDown,
        (event: PointerEvent<HTMLDivElement>) => {
          if (disabled) return;
          event.preventDefault();
          draggingRef.current = true;
          updateFromClientX(event.clientX);
          thumbRef.current?.focus();
        },
      ),
    }),
    [disabled, invalid, updateFromClientX],
  );

  const getRangeProps = useCallback(
    (userProps: HTMLAttributes<HTMLDivElement> = {}) => ({
      ...userProps,
      style: {
        '--slider-percent': `${percent}%`,
        ...userProps.style,
      } as CSSProperties,
    }),
    [percent],
  );

  const commitValue = useCallback(
    (next: number) => {
      const stepped = clampAndStep(next, min, max, step);
      setValue(stepped);
      onValueCommit?.(stepped);
    },
    [max, min, onValueCommit, setValue, step],
  );

  const getThumbProps = useCallback(
    (userProps: HTMLAttributes<HTMLDivElement> = {}) => ({
      ...userProps,
      id: userProps.id ?? field?.controlId,
      role: 'slider' as const,
      tabIndex: (disabled ? -1 : (userProps.tabIndex ?? 0)) as 0 | -1,
      'aria-label': userProps['aria-label'] ?? ariaLabel,
      'aria-labelledby':
        userProps['aria-labelledby'] ??
        (userProps['aria-label'] || ariaLabel ? undefined : field?.labelId),
      'aria-describedby': userProps['aria-describedby'] ?? field?.describedBy,
      'aria-valuemin': min,
      'aria-valuemax': max,
      'aria-valuenow': value,
      'aria-valuetext': userProps['aria-valuetext'] ?? ariaValueText,
      'aria-disabled': disabled || undefined,
      'data-disabled': disabled ? ('' as const) : undefined,
      'data-invalid': invalid ? ('' as const) : undefined,
      style: {
        '--slider-percent': `${percent}%`,
        ...userProps.style,
      } as CSSProperties,
      onKeyDown: composeEventHandlers(userProps.onKeyDown, (event: KeyboardEvent<HTMLDivElement>) => {
        if (disabled) return;
        let next: number | null = null;
        switch (event.key) {
          case 'ArrowRight':
          case 'ArrowUp':
            next = value + step;
            break;
          case 'ArrowLeft':
          case 'ArrowDown':
            next = value - step;
            break;
          case 'PageUp':
            next = value + resolvedLargeStep;
            break;
          case 'PageDown':
            next = value - resolvedLargeStep;
            break;
          case 'Home':
            next = min;
            break;
          case 'End':
            next = max;
            break;
        }
        if (next !== null) {
          event.preventDefault();
          commitValue(next);
        }
      }),
    }),
    [
      ariaLabel,
      ariaValueText,
      commitValue,
      disabled,
      field?.controlId,
      field?.describedBy,
      field?.labelId,
      invalid,
      max,
      min,
      percent,
      resolvedLargeStep,
      step,
      value,
    ],
  );

  return {
    value,
    min,
    max,
    step,
    percent,
    disabled,
    invalid,
    trackRef,
    thumbRef,
    setValue,
    getTrackProps,
    getRangeProps,
    getThumbProps,
  };
}
