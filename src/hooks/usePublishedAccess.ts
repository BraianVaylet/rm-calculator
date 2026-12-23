import { useCallback, useEffect, useRef, useState } from 'react';
import type { PublishedAccess } from '../data/ports';
import { useRepositories } from '../data/RepositoriesContext';
import { type AppError, toAppError } from '../domain/errors';

type State = {
  /** `null`: no hay ninguno publicado. `undefined`: todavía no se sabe. */
  access: PublishedAccess | null | undefined;
  error: AppError | null;
  loading: boolean;
};

/**
 * El código vigente, para el profe (spec 016). Se lee del servidor al montar, así que quien
 * lo muestra se monta cada vez que se abre: nunca se ve ni se comparte uno anterior.
 */
export function usePublishedAccess(): State & { reload: () => void } {
  const { access: repo } = useRepositories();
  const [state, setState] = useState<State>({ access: undefined, error: null, loading: true });
  // El pedido vigente: la respuesta de uno anterior se ignora.
  const current = useRef(0);

  const reload = useCallback(() => {
    current.current += 1;
    const request = current.current;
    const settle = (next: Pick<State, 'access' | 'error'>) => {
      if (request === current.current) setState({ ...next, loading: false });
    };
    setState((previous) => ({ ...previous, loading: true }));
    repo.published().then(
      (access) => settle({ access, error: null }),
      (error: unknown) => settle({ access: undefined, error: toAppError(error) }),
    );
  }, [repo]);

  useEffect(() => {
    reload();
    return () => {
      current.current += 1;
    };
  }, [reload]);

  return { ...state, reload };
}

/** Cuántas cuentas cargaron esa versión. `undefined` mientras no se sabe o si falló. */
export function useEnabledCount(version: number | undefined): number | undefined {
  const { access: repo } = useRepositories();
  const [counted, setCounted] = useState<{ version: number; count: number }>();

  useEffect(() => {
    if (version === undefined) return;
    let current = true;
    repo.enabledCount(version).then(
      (count) => {
        if (current) setCounted({ version, count });
      },
      () => {},
    );
    return () => {
      current = false;
    };
  }, [version, repo]);

  return counted?.version === version ? counted?.count : undefined;
}
