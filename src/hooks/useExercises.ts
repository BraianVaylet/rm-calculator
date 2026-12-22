import { useCallback } from 'react';
import type { ErrorCallback } from '../data/ports';
import { useRepositories } from '../data/RepositoriesContext';
import type { AppError } from '../domain/errors';
import type { ExerciseListItem } from '../domain/models';
import { useKeyedSubscription } from './useKeyedSubscription';

// Lista de la Home (EJE-A3..A8): suscripción a `watchList` del usuario con sesión.
export function useExercises(uid: string): {
  /** `undefined` hasta el primer snapshot (003 tech §6). */
  items: ExerciseListItem[] | undefined;
  error: AppError | null;
} {
  const { exercises, snapshot } = useRepositories();
  const subscribe = useCallback(
    (onData: (items: ExerciseListItem[]) => void, onError: ErrorCallback) =>
      exercises(uid).watchList(onData, onError),
    [exercises, uid],
  );
  const { value, error } = useKeyedSubscription(uid, subscribe, snapshot.readList);
  return { items: value, error };
}
