import { useEffect, useState } from 'react';
import type { ErrorCallback, Unsubscribe } from '../data/ports';
import type { AppError } from '../domain/errors';
import { useAccessRecheck } from './useAccess';

export type SubscriptionState<T> = {
  /** `undefined` hasta el primer snapshot (003 tech §6). */
  value: T | undefined;
  /** Un error no borra el último valor: la UI muestra el banner arriba. */
  error: AppError | null;
};

function initial<T>(key: string, value?: T): SubscriptionState<T> & { key: string } {
  return { key, value, error: null };
}

/**
 * Suscripción de la UI a un `watch*` del repositorio. El estado guarda de qué
 * `key` es (uid, o uid + id): al cambiar se descarta en el mismo render, sin
 * mostrar ni un cuadro los datos de la cuenta o el ejercicio anterior.
 * `subscribe` tiene que ser estable mientras no cambie `key`. `seed` da el valor del
 * primer render, si ya se conoce.
 */
export function useKeyedSubscription<T>(
  key: string,
  subscribe: (onData: (value: T) => void, onError: ErrorCallback) => Unsubscribe,
  seed?: (key: string) => T | undefined,
): SubscriptionState<T> {
  const [state, setState] = useState(() => initial(key, seed?.(key)));
  const recheckAccess = useAccessRecheck();

  useEffect(() => {
    const update = (patch: Partial<SubscriptionState<T>>) =>
      setState((prev) => ({ ...(prev.key === key ? prev : initial<T>(key)), ...patch }));
    return subscribe(
      (value) => update({ value }),
      (error) => {
        update({ error });
        // Sin nada guardado que mostrar: en su lugar va la pantalla del código (spec 016).
        if (error.code === 'ACCESS_REQUIRED') recheckAccess();
      },
    );
  }, [key, subscribe, recheckAccess]);

  const current = state.key === key ? state : initial<T>(key);
  return { value: current.value, error: current.error };
}
