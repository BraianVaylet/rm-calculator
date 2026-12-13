import { useEffect, useState } from 'react';
import type { ErrorCallback, Unsubscribe } from '../data/ports';
import type { AppError } from '../domain/errors';

export type SubscriptionState<T> = {
  /** `undefined` hasta el primer snapshot (003 tech §6). */
  value: T | undefined;
  /** Un error no borra el último valor: la UI muestra el banner arriba. */
  error: AppError | null;
};

function initial<T>(key: string): SubscriptionState<T> & { key: string } {
  return { key, value: undefined, error: null };
}

/**
 * Suscripción de la UI a un `watch*` del repositorio. El estado guarda de qué
 * `key` es (uid, o uid + id): al cambiar se descarta en el mismo render, sin
 * mostrar ni un cuadro los datos de la cuenta o el ejercicio anterior.
 * `subscribe` tiene que ser estable mientras no cambie `key`.
 */
export function useKeyedSubscription<T>(
  key: string,
  subscribe: (onData: (value: T) => void, onError: ErrorCallback) => Unsubscribe,
): SubscriptionState<T> {
  const [state, setState] = useState(() => initial<T>(key));

  useEffect(() => {
    const update = (patch: Partial<SubscriptionState<T>>) =>
      setState((prev) => ({ ...(prev.key === key ? prev : initial<T>(key)), ...patch }));
    return subscribe(
      (value) => update({ value }),
      (error) => update({ error }),
    );
  }, [key, subscribe]);

  const current = state.key === key ? state : initial<T>(key);
  return { value: current.value, error: current.error };
}
