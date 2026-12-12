import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';
import type { AuthUser } from '../data/ports';
import { useRepositories } from '../data/RepositoriesContext';

export type Session =
  | { status: 'loading'; user: null }
  | { status: 'signedOut'; user: null }
  | { status: 'signedIn'; user: AuthUser };

const SessionContext = createContext<Session | null>(null);

// Una sola suscripción a AuthService para toda la app.
export function SessionProvider({ children }: { children: ReactNode }) {
  const { auth } = useRepositories();
  const [session, setSession] = useState<Session>({ status: 'loading', user: null });

  useEffect(
    () =>
      auth.onChange((user) =>
        setSession(user ? { status: 'signedIn', user } : { status: 'signedOut', user: null }),
      ),
    [auth],
  );

  return <SessionContext value={session}>{children}</SessionContext>;
}

export function useSession(): Session {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession necesita un SessionProvider arriba');
  return value;
}
