'use client';

import { createContext, useContext } from 'react';
import type { Context, Provider } from 'react';

/** Creates a strict React Context pair that throws a clear error outside its Provider. */
export function createStrictContext<T>(
  displayName: string,
): readonly [Provider<T | null>, (consumerName?: string) => T, Context<T | null>] {
  const StrictContext = createContext<T | null>(null);
  StrictContext.displayName = displayName;

  function useStrictContext(consumerName?: string): T {
    const value = useContext(StrictContext);
    if (value === null) {
      const target = consumerName ? `<${consumerName}>` : 'Consumer';
      throw new Error(`${target} must be rendered inside <${displayName}>.`);
    }
    return value;
  }

  return [StrictContext.Provider, useStrictContext, StrictContext] as const;
}
