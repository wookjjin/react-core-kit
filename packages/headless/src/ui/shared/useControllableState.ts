'use client';

import { useCallback, useState } from 'react';

export interface UseControllableStateParams<T> {
  prop?: T;
  defaultProp: T;
  onChange?: (next: T) => void;
}

/** Manages state that can operate as either controlled or uncontrolled. */
export function useControllableState<T>({
  prop,
  defaultProp,
  onChange,
}: UseControllableStateParams<T>): readonly [T, (next: T | ((prev: T) => T)) => void] {
  const [uncontrolled, setUncontrolled] = useState<T>(defaultProp);
  const isControlled = prop !== undefined;
  const value = isControlled ? prop : uncontrolled;

  const setValue = useCallback(
    (next: T | ((prev: T) => T)) => {
      const resolved =
        typeof next === 'function' ? (next as (prev: T) => T)(value) : next;

      if (!isControlled) {
        setUncontrolled(resolved);
      }
      if (!Object.is(resolved, value)) {
        onChange?.(resolved);
      }
    },
    [isControlled, onChange, value],
  );

  return [value, setValue] as const;
}
