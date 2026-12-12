import { useCallback, useRef, useState } from 'react';
import { type AppError, toAppError } from '../domain/errors';

export type AuthActionKind = 'email' | 'google';

export type AuthAction = {
  /** Qué botón muestra el spinner; con cualquiera activo, todos quedan deshabilitados. */
  busy: AuthActionKind | null;
  /** Error para el banner. */
  error: AppError | null;
  /** Primer mensaje por campo de un error VALIDATION. */
  fields: Record<string, string>;
  run(kind: AuthActionKind, action: () => Promise<unknown>): Promise<void>;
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

// 001 tech §6: un envío a la vez. El ref se marca en el mismo tick del evento,
// así Enter + clic seguidos no disparan dos llamadas aunque el estado no se haya
// renderizado todavía.
export function useAuthAction(): AuthAction {
  const running = useRef(false);
  const [busy, setBusy] = useState<AuthActionKind | null>(null);
  const [error, setError] = useState<AppError | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  const run = useCallback(async (kind: AuthActionKind, action: () => Promise<unknown>) => {
    if (running.current) return;
    running.current = true;
    setBusy(kind);
    setError(null);
    setFields({});
    try {
      await action();
    } catch (thrown) {
      const appError = toAppError(thrown);
      if (appError.code === 'VALIDATION') setFields(firstMessages(appError.fields));
      else if (appError.code !== 'CANCELLED') setError(appError);
    } finally {
      running.current = false;
      setBusy(null);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return { busy, error, fields, run, clearError };
}
