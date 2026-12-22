import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { SessionUser } from '../app/session';
import type { KnownAccess } from '../data/localSnapshot';
import { useRepositories } from '../data/RepositoriesContext';
import { type Access, nextAccess } from '../domain/access';
import { todayLocal } from '../domain/format';

/**
 * Cuánto se espera la primera revisión. Con señal mala puede tardar mucho más: se entra y
 * se corrige cuando llega. Lo que no corresponde ver lo niega el servidor (ACC-A8).
 */
export const ACCESS_TIMEOUT_MS = 3000;

/** Vuelve a revisar el acceso. Lo pide quien recibe un `ACCESS_REQUIRED` del servidor. */
export const AccessRecheckContext = createContext<() => void>(() => {});

export const useAccessRecheck = () => useContext(AccessRecheckContext);

/**
 * Código de acceso de la cuenta (spec 016, ACC-A6). Se revisa al entrar y al volver a la app
 * otro día, nunca mientras se la usa; con lo guardado se entra al instante. El profe no lo
 * necesita y no gasta la lectura.
 */
export function useAccess(user: SessionUser): {
  access: Access;
  /** Carga el código; si falla, lanza el `AppError` para mostrarlo en el formulario. */
  redeem(code: string): Promise<void>;
  recheck(): void;
} {
  const { access: repo, snapshot } = useRepositories();
  const { uid, isAdmin, roleKnown } = user;
  const [known, setKnown] = useState<Access>(
    () => snapshot.readAccess(uid) ?? { state: 'checking' },
  );
  const latest = useRef(known);
  // La revisión vigente: la respuesta de una anterior se ignora.
  const sequence = useRef(0);
  const checkedOn = useRef<string | null>(null);

  const save = useCallback(
    (next: KnownAccess) => {
      latest.current = next;
      setKnown(next);
      snapshot.writeAccess(uid, next);
    },
    [snapshot, uid],
  );

  const check = useCallback(async () => {
    sequence.current += 1;
    const id = sequence.current;
    checkedOn.current = todayLocal();
    const status = await repo.status(uid).catch(() => null);
    if (id === sequence.current) save(nextAccess(status, latest.current));
  }, [repo, uid, save]);

  const needsCode = roleKnown && !isAdmin;
  useEffect(() => {
    if (!needsCode) return;
    void check();
    const onVisible = () => {
      if (document.visibilityState === 'visible' && checkedOn.current !== todayLocal()) {
        void check();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      sequence.current += 1;
    };
  }, [needsCode, check]);

  const waiting = !isAdmin && known.state === 'checking';
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => save(nextAccess(null, latest.current)), ACCESS_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [waiting, save]);

  const redeem = useCallback(
    async (code: string) => {
      await repo.redeem(uid, code);
      sequence.current += 1;
      save({ state: 'allowed' });
    },
    [repo, uid, save],
  );

  const recheck = useCallback(() => {
    if (needsCode) void check();
  }, [needsCode, check]);

  return { access: isAdmin ? { state: 'allowed' } : known, redeem, recheck };
}
