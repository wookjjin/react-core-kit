'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useRouter } from 'next/navigation';
import {
  canManageBilling,
  canManageSettings,
  canManageUsers,
  createDemoSessionForRole,
  type ConsoleSession,
  type SessionRole,
} from '@/shared/lib';

export interface ConsoleSessionContextValue {
  session: ConsoleSession | null;
  switching: boolean;
  canManageUsers: boolean;
  canManageBilling: boolean;
  canManageSettings: boolean;
  switchRole: (role: SessionRole) => Promise<ConsoleSession | null>;
  resetSession: () => Promise<ConsoleSession | null>;
}

const FALLBACK_SESSION = createDemoSessionForRole('admin', true);

const DEFAULT_CONTEXT_VALUE: ConsoleSessionContextValue = {
  session: FALLBACK_SESSION,
  switching: false,
  canManageUsers: true,
  canManageBilling: true,
  canManageSettings: true,
  switchRole: async () => null,
  resetSession: async () => null,
};

const ConsoleSessionContext = createContext<ConsoleSessionContextValue>(DEFAULT_CONTEXT_VALUE);

export interface ConsoleSessionProviderProps {
  initialSession: ConsoleSession | null;
  children: ReactNode;
}

/** Provides active HMAC session state, capability booleans, and demo persona switching. */
export function ConsoleSessionProvider({
  initialSession,
  children,
}: ConsoleSessionProviderProps) {
  const router = useRouter();
  const [session, setSession] = useState<ConsoleSession | null>(initialSession);
  const [switching, setSwitching] = useState(false);

  const switchRole = useCallback(
    async (role: SessionRole): Promise<ConsoleSession | null> => {
      setSwitching(true);
      try {
        const res = await fetch('/api/auth/session', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role }),
        });
        if (!res.ok) {
          return null;
        }
        const data = (await res.json()) as { user?: ConsoleSession };
        if (!data.user) {
          return null;
        }
        setSession(data.user);
        router.refresh();
        return data.user;
      } catch {
        return null;
      } finally {
        setSwitching(false);
      }
    },
    [router],
  );

  const resetSession = useCallback(async (): Promise<ConsoleSession | null> => {
    setSwitching(true);
    try {
      const delRes = await fetch('/api/auth/session', {
        method: 'DELETE',
        credentials: 'same-origin',
      });
      if (!delRes.ok) {
        return null;
      }
      const getRes = await fetch('/api/auth/session', {
        method: 'GET',
        credentials: 'same-origin',
      });
      if (!getRes.ok) {
        setSession(null);
        router.refresh();
        return null;
      }
      const data = (await getRes.json()) as { user?: ConsoleSession };
      const nextSession = data.user ?? FALLBACK_SESSION;
      setSession(nextSession);
      router.refresh();
      return nextSession;
    } catch {
      return null;
    } finally {
      setSwitching(false);
    }
  }, [router]);

  const value = useMemo<ConsoleSessionContextValue>(() => {
    const activeRole = session?.role;
    return {
      session,
      switching,
      canManageUsers: activeRole ? canManageUsers(activeRole) : false,
      canManageBilling: activeRole ? canManageBilling(activeRole) : false,
      canManageSettings: activeRole ? canManageSettings(activeRole) : false,
      switchRole,
      resetSession,
    };
  }, [resetSession, session, switchRole, switching]);

  return (
    <ConsoleSessionContext.Provider value={value}>
      {children}
    </ConsoleSessionContext.Provider>
  );
}

export function useConsoleSession(): ConsoleSessionContextValue {
  return useContext(ConsoleSessionContext);
}
