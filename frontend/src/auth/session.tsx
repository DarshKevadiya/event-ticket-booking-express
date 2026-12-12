import { createContext, type ReactNode, useContext, useMemo, useState } from 'react';
import { type Api, createApi } from '../api/client';
import type { Session, User } from '../api/types';

const STORAGE_KEY = 'session';

interface SessionContextValue {
  user: User | null;
  /** API client that already carries the token of the current user. */
  api: Api;
  logIn: (session: Session) => void;
  logOut: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState(readSavedSession);

  const value = useMemo(() => {
    const logIn = (next: Session) => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setSession(next);
    };
    const logOut = () => {
      localStorage.removeItem(STORAGE_KEY);
      setSession(null);
    };
    return {
      user: session?.user ?? null,
      api: createApi(session?.token ?? null, logOut),
      logIn,
      logOut,
    };
  }, [session]);

  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession(): SessionContextValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession must be used inside SessionProvider');
  return value;
}

function readSavedSession(): Session | null {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
  } catch {
    return null;
  }
}
