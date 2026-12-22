import { useCallback, useEffect, useRef, useState } from 'react';
import type { AthleteExercise, AthletesOverview } from '../data/ports';
import { useRepositories } from '../data/RepositoriesContext';
import { type AppError, toAppError } from '../domain/errors';

type State = {
  key: string;
  data: AthletesOverview | undefined;
  readAt: number | undefined;
  error: AppError | null;
  retrying: boolean;
};

const initial = (key: string): State => ({
  key,
  data: undefined,
  readAt: undefined,
  error: null,
  retrying: false,
});

/**
 * Atletas activos y marcas por ejercicio para el profe (spec 012, MEJ-A10, A13; spec 017,
 * LEC-A6). Se piden al abrir «Atletas», sin registros y sin escuchar en vivo; el repositorio
 * lee del servidor una vez por día (ATL-A7).
 * Con `null` («Mías», o quien no es el profe) no pide nada.
 */
export function useAthletes(adminUid: string | null): {
  /** `undefined` mientras carga. */
  athletes: AthletesOverview['athletes'] | undefined;
  /** De la misma lectura que `athletes`. */
  exercises: AthletesOverview['exercises'] | undefined;
  /** Quién cargó el código de acceso; `null` si no había uno publicado (ACC-A12). */
  access: AthletesOverview['access'] | undefined;
  /** Cuántos activos e inactivos hay (ATL-A8). */
  counts: AthletesOverview['counts'] | undefined;
  /** Cuándo se leyó la lista del servidor (ATL-A7). */
  readAt: number | undefined;
  error: AppError | null;
  /** Vuelve a pedir lo que falló: el error sigue a la vista hasta que haya respuesta. */
  retry: () => void;
  retrying: boolean;
} {
  const { athletes: repo } = useRepositories();
  const key = adminUid ?? '';
  const [state, setState] = useState<State>(() => initial(key));

  // El pedido vigente: la respuesta de uno anterior se ignora.
  const current = useRef(0);

  const load = useCallback(() => {
    if (adminUid === null) return;
    current.current += 1;
    const request = current.current;
    const settle = (result: Partial<State>) => {
      if (request === current.current) setState({ ...initial(adminUid), ...result });
    };
    repo.list(adminUid).then(settle, (error: unknown) => settle({ error: toAppError(error) }));
  }, [adminUid, repo]);

  useEffect(() => {
    if (adminUid === null) return;
    setState(initial(adminUid));
    load();
    return () => {
      current.current += 1;
    };
  }, [adminUid, load]);

  const retry = useCallback(() => {
    setState((previous) => ({ ...previous, retrying: true }));
    load();
  }, [load]);

  // Otra cuenta en el mismo render: nada de la anterior.
  const { data, readAt, error, retrying } = state.key === key ? state : initial(key);
  return {
    athletes: data?.athletes,
    exercises: data?.exercises,
    access: data?.access,
    counts: data?.counts,
    readAt,
    error,
    retry,
    retrying,
  };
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
