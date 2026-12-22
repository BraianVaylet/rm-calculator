import { useEffect, useRef, useState } from 'react';
import type { AthleteExercise, AthleteSummary } from '../data/ports';
import { useRepositories } from '../data/RepositoriesContext';
import { type AppError, toAppError } from '../domain/errors';

type State = {
  key: string;
  athletes: AthleteSummary[] | undefined;
  readAt: number | undefined;
  error: AppError | null;
};

const initial = (key: string): State => ({
  key,
  athletes: undefined,
  readAt: undefined,
  error: null,
});

/**
 * Atletas activos para el profe (spec 012, MEJ-A10, A13). Se piden al abrir «Atletas», sin
 * registros y sin escuchar en vivo; el repositorio lee del servidor una vez por día (ATL-A7).
 * Con `null` («Mías», o quien no es el profe) no pide nada.
 */
export function useAthletes(adminUid: string | null): {
  /** `undefined` mientras carga. */
  athletes: AthleteSummary[] | undefined;
  /** Cuándo se leyó la lista del servidor (ATL-A7). */
  readAt: number | undefined;
  error: AppError | null;
} {
  const { athletes: repo } = useRepositories();
  const key = adminUid ?? '';
  const [state, setState] = useState<State>(() => initial(key));

  useEffect(() => {
    if (adminUid === null) return;
    let active = true;
    setState(initial(adminUid));
    repo.list(adminUid).then(
      ({ data, readAt }) => {
        if (active) setState({ key: adminUid, athletes: data, readAt, error: null });
      },
      (error: unknown) => {
        if (active) setState({ ...initial(adminUid), error: toAppError(error) });
      },
    );
    return () => {
      active = false;
    };
  }, [adminUid, repo]);

  // Otra cuenta en el mismo render: nada de la anterior.
  return state.key === key ? state : initial(key);
}

type Loaded = { exercises?: AthleteExercise[]; readAt?: number; error?: AppError };

/**
 * Ejercicios con marca del atleta elegido (MEJ-A13). Cada atleta se pide una sola vez
 * mientras la pantalla está abierta, y se lee del servidor una vez por día (ATL-A7); si
 * falla, se reintenta al volver a elegirlo.
 */
export function useAthleteExercises(uid: string | undefined): {
  /** `undefined` mientras carga. */
  exercises: AthleteExercise[] | undefined;
  /** Cuándo se leyó este atleta del servidor (ATL-A7): puede ser después que la lista. */
  readAt: number | undefined;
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
      ({ data, readAt }) => setLoaded((map) => new Map(map).set(uid, { exercises: data, readAt })),
      (error: unknown) => {
        requested.current.delete(uid);
        setLoaded((map) => new Map(map).set(uid, { error: toAppError(error) }));
      },
    );
  }, [uid, repo]);

  const entry = uid ? loaded.get(uid) : undefined;
  return { exercises: entry?.exercises, readAt: entry?.readAt, error: entry?.error ?? null };
}
