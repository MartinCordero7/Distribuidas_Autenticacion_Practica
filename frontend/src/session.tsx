import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { onIdTokenChanged, signOut, type User } from 'firebase/auth';
import { auth } from './firebase';

export type Role = 'USER' | 'ADMIN';
type Session =
  | { state: 'loading' | 'anonymous' | 'error' }
  | { state: 'authenticated'; user: User; role: Role };

const SessionContext = createContext<Session>({ state: 'loading' });

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>({ state: 'loading' });
  useEffect(() => {
    if (!auth) { setSession({ state: 'error' }); return; }
    let sequence = 0;
    const unsubscribe = onIdTokenChanged(auth, async (user) => {
      const current = ++sequence;
      if (!user) { setSession({ state: 'anonymous' }); return; }
      try {
        const token = await user.getIdTokenResult();
        if (current === sequence) {
          setSession({ state: 'authenticated', user, role: token.claims.admin === true ? 'ADMIN' : 'USER' });
        }
      } catch {
        if (current === sequence) setSession({ state: 'error' });
      }
    }, () => { sequence++; setSession({ state: 'error' }); });
    return () => { sequence++; unsubscribe(); };
  }, []);
  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}

export const useSession = () => useContext(SessionContext);

export function useAccount() {
  const session = useSession();
  if (session.state !== 'authenticated') throw new Error('Se requiere una sesión activa.');
  return session;
}

export async function endSession(user?: User) {
  if (auth && (!user || auth.currentUser === user)) await signOut(auth);
}
