import { useEffect, useState } from 'react';
import type { ExerciseDetail } from '../data/ports';
import { useRepositories } from '../data/RepositoriesContext';
import type { AppError } from '../domain/errors';
import type { ExerciseListItem } from '../domain/models';
import { useExercises } from './useExercises';

type Details = Readonly<Record<string, ExerciseDetail | null>>;

type DetailsState = { key: string; details: Details; error: AppError | null };

const hasMark = (item: ExerciseListItem) => item.currentRm !== null || item.currentReps !== null;

/**
 * Spec 011 tech §2: la lista (`watchList`) más el historial (`watchDetail`) de cada
 * ejercicio con marca. Sin método nuevo en el puerto; offline sale de la caché.
 */
export function useStats(uid: string): {
  /** `undefined` hasta el primer snapshot de la lista. */
  items: ExerciseListItem[] | undefined;
  /** Por id, solo los ejercicios con marca que ya emitieron su primer snapshot. */
  details: Details;
  loading: boolean;
  error: AppError | null;
} {
  const { exercises } = useRepositories();
  const { items, error: listError } = useExercises(uid);
  const ids = (items ?? [])
    .filter(hasMark)
    .map((item) => item.id)
    .sort();
  // Clave estable mientras no cambie el conjunto de ejercicios con marca.
  const key = JSON.stringify([uid, ids]);
  const [state, setState] = useState<DetailsState>({ key, details: {}, error: null });

  useEffect(() => {
    const [owner, wanted] = JSON.parse(key) as [string, string[]];
    setState((prev) => ({
      key,
      details: Object.fromEntries(
        wanted.filter((id) => id in prev.details).map((id) => [id, prev.details[id] ?? null]),
      ),
      error: null,
    }));
    const repo = exercises(owner);
    const offs = wanted.map((id) =>
      repo.watchDetail(
        id,
        (detail) => setState((prev) => ({ ...prev, details: { ...prev.details, [id]: detail } })),
        (error) => setState((prev) => ({ ...prev, error })),
      ),
    );
    return () => {
      for (const off of offs) off();
    };
  }, [key, exercises]);

  // Mientras el efecto no corrió para la clave nueva, se muestran los detalles que ya
  // había del mismo usuario: sumar un ejercicio no vuelve a mostrar esqueletos.
  const sameOwner = (JSON.parse(state.key) as [string])[0] === uid;
  const details: Details = sameOwner
    ? Object.fromEntries(
        ids.filter((id) => id in state.details).map((id) => [id, state.details[id] ?? null]),
      )
    : {};
  return {
    items,
    details,
    loading: items === undefined || ids.some((id) => !(id in details)),
    error: listError ?? (sameOwner ? state.error : null),
  };
}
