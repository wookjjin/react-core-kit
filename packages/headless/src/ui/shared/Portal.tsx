'use client';

import { useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

export interface PortalProps {
  children: ReactNode;
  container?: Element | null;
  disabled?: boolean;
}

const emptySubscribe = () => () => {};

/** Hydration-safe Portal that mounts children into document.body or a custom container. */
export function Portal({ children, container, disabled = false }: PortalProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  if (disabled) {
    return <>{children}</>;
  }

  if (!mounted) {
    return null;
  }

  const target = container ?? document.body;
  if (!target) {
    return null;
  }

  return createPortal(children, target);
}
