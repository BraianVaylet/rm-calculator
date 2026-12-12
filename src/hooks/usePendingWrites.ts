import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { useRepositories } from '../data/RepositoriesContext';
import type { AppError } from '../domain/errors';

// Estado del rastreador de escrituras para la UI (006 tech §3): `count` para el
// aviso "Cambios sin sincronizar" (OFF-A4) y `error` para el banner de rechazo
// (OFF-A5), que se cierra con `dismissError`.
export function usePendingWrites(): {
  count: number;
  error: AppError | null;
  dismissError: () => void;
} {
  const { pending } = useRepositories();
  const count = useSyncExternalStore(pending.subscribe, pending.count);
  const [error, setError] = useState<AppError | null>(null);

  useEffect(() => pending.onError(setError), [pending]);

  const dismissError = useCallback(() => setError(null), []);
  return { count, error, dismissError };
}
