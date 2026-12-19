import { useEffect, useRef, useState } from 'react';
import type { AthleteExercise, AthleteSummary } from '../data/ports';
import { useRepositories } from '../data/RepositoriesContext';
import { type AppError, toAppError } from '../domain/errors';

type State = { key: string; athletes: AthleteSummary[] | undefined; error: AppError | null };

/**
 * Atletas activos para el profe (spec 012, MEJ-A10, A13). Se cargan una vez al abrir
 * «Atletas», sin registros: son datos de consulta y no hace falta escucharlos en vivo.
 */
export function useAthletes(adminUid: string): {
  /** `undefined` mientras carga. */
  athletes: AthleteSummary[] | undefined;
  error: AppError | null;
} {
  const { athletes: repo } = useRepositories();
  const [state, setState] = useState<State>({ key: adminUid, athletes: undefined, error: null });

  useEffect(() => {
    let active = true;
    setState({ key: adminUid, athletes: undefined, error: null });
    repo.list(adminUid).then(
      (athletes) => {
        if (active) setState({ key: adminUid, athletes, error: null });
      },
      (error: unknown) => {
        if (active) setState({ key: adminUid, athletes: undefined, error: toAppError(error) });
      },
    );
    return () => {
      active = false;
    };
  }, [adminUid, repo]);

  // Otra cuenta en el mismo render: nada de la anterior.
  return state.key === adminUid ? state : { athletes: undefined, error: null };
}

type Loaded = { exercises?: AthleteExercise[]; error?: AppError };

/**
 * Ejercicios con marca del atleta elegido (MEJ-A13). Cada atleta se pide una sola vez
 * mientras la pantalla está abierta; si falla, se reintenta al volver a elegirlo.
 */
export function useAthleteExercises(uid: string | undefined): {
  /** `undefined` mientras carga. */
  exercises: AthleteExercise[] | undefined;
  error: AppError | null;
} {
  const { athletes: repo } = useRepositories();
  const [loaded, setLoaded] = useState<ReadonlyMap<string, Loaded>>(() => new Map());
  // Pedidos en curso o resueltos: evita repetir la lectura (también con StrictMode).
  const requested = useRef(new Set<string>());

  useEffect(() => {
    if (!uid || requested.current.has(uid)) return;
    requested.current.add(uid);
    // Un reintento no muestra el error anterior: vuelven los esqueletos (ATL-A6).
    setLoaded((map) => {
      if (!map.has(uid)) return map;
      const next = new Map(map);
      next.delete(uid);
      return next;
    });
    repo.load(uid).then(
      (exercises) => setLoaded((map) => new Map(map).set(uid, { exercises })),
      (error: unknown) => {
        requested.current.delete(uid);
        setLoaded((map) => new Map(map).set(uid, { error: toAppError(error) }));
      },
    );
  }, [uid, repo]);

  const entry = uid ? loaded.get(uid) : undefined;
  return { exercises: entry?.exercises, error: entry?.error ?? null };
}
