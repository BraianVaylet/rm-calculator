import { useCallback, useRef, useState } from 'react';
import { type AppError, toAppError } from '../domain/errors';

export type Action<K extends string> = {
  /** Qué botón muestra el spinner; con cualquiera activo, todos quedan deshabilitados. */
  busy: K | null;
  /** Error para el banner. */
  error: AppError | null;
  /** Primer mensaje por campo de un error VALIDATION o de un código de acceso incorrecto. */
  fields: Record<string, string>;
  run(kind: K, action: () => Promise<unknown>): Promise<void>;
  clearError(): void;
};

function firstMessages(fields: AppError['fields']): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, messages] of Object.entries(fields ?? {})) {
    const [first] = messages;
    if (first) result[key] = first;
  }
  return result;
}

// Un envío a la vez (001 tech §6, 004 tech §4). `kind` dice qué botón lleva el
// spinner cuando una pantalla tiene más de uno. El ref se marca en el mismo tick del evento,
// así Enter + clic seguidos no disparan dos llamadas aunque el estado no se haya
// renderizado todavía.
export function useAction<K extends string>(): Action<K> {
  const running = useRef(false);
  const [busy, setBusy] = useState<K | null>(null);
  const [error, setError] = useState<AppError | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  const run = useCallback(async (kind: K, action: () => Promise<unknown>) => {
    if (running.current) return;
    running.current = true;
    setBusy(kind);
    setError(null);
    setFields({});
    try {
      await action();
    } catch (thrown) {
      const appError = toAppError(thrown);
      if (appError.code === 'VALIDATION' || appError.code === 'ACCESS_CODE')
        setFields(firstMessages(appError.fields));
      else if (appError.code !== 'CANCELLED') setError(appError);
    } finally {
      running.current = false;
      setBusy(null);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return { busy, error, fields, run, clearError };
}
