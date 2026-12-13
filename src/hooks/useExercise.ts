import { useCallback } from 'react';
import type { ErrorCallback, ExerciseDetail } from '../data/ports';
import { useRepositories } from '../data/RepositoriesContext';
import type { AppError } from '../domain/errors';
import { useKeyedSubscription } from './useKeyedSubscription';

// Detalle de un ejercicio (EJE-A19, A20): suscripción a `watchDetail`.
export function useExercise(
  uid: string,
  id: string,
): {
  /** `undefined` cargando; `null` si no existe o se borró (EJE-A20). */
  detail: ExerciseDetail | null | undefined;
  error: AppError | null;
} {
  const { exercises } = useRepositories();
  const subscribe = useCallback(
    (onData: (detail: ExerciseDetail | null) => void, onError: ErrorCallback) =>
      exercises(uid).watchDetail(id, onData, onError),
    [exercises, uid, id],
  );
  // JSON del par: un uid o id con «/» no puede chocar con otra combinación.
  const { value, error } = useKeyedSubscription(JSON.stringify([uid, id]), subscribe);
  return { detail: value, error };
}
