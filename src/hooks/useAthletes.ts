import { useEffect, useState } from 'react';
import type { Athlete } from '../data/ports';
import { useRepositories } from '../data/RepositoriesContext';
import { type AppError, toAppError } from '../domain/errors';

type State = { key: string; athletes: Athlete[] | undefined; error: AppError | null };

/**
 * Atletas activos para el profe (spec 012, MEJ-A10). Se cargan una vez al abrir
 * «Atletas»: son datos de consulta y no hace falta escucharlos en vivo.
 */
export function useAthletes(adminUid: string): {
  /** `undefined` mientras carga. */
  athletes: Athlete[] | undefined;
  error: AppError | null;
} {
  const { athletes: repo } = useRepositories();
  const [state, setState] = useState<State>({ key: adminUid, athletes: undefined, error: null });

  useEffect(() => {
    let active = true;
    setState({ key: adminUid, athletes: undefined, error: null });
    repo.load(adminUid).then(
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
