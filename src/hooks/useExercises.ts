import { useEffect, useState } from 'react';
import { useRepositories } from '../data/RepositoriesContext';
import type { AppError } from '../domain/errors';
import type { ExerciseListItem } from '../domain/models';

type ListState = {
  /** `undefined` hasta el primer snapshot (003 tech §6). */
  items: ExerciseListItem[] | undefined;
  error: AppError | null;
};

// Lista de la Home (EJE-A3..A8): suscripción a `watchList` del usuario con sesión.
// El estado guarda de qué uid es: al cambiar de cuenta se descarta en el mismo
// render, sin mostrar ni un cuadro la lista de la anterior.
export function useExercises(uid: string): ListState {
  const { exercises } = useRepositories();
  const [state, setState] = useState<ListState & { uid: string }>(() => initial(uid));

  useEffect(() => {
    const update = (patch: Partial<ListState>) =>
      setState((prev) => ({ ...(prev.uid === uid ? prev : initial(uid)), ...patch }));
    return exercises(uid).watchList(
      (items) => update({ items }),
      (error) => update({ error }),
    );
  }, [exercises, uid]);

  return state.uid === uid ? { items: state.items, error: state.error } : initial(uid);
}

function initial(uid: string) {
  return { uid, items: undefined, error: null };
}
