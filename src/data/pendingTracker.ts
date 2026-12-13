import { AppError, isAppError } from '../domain/errors';
import type { Unsubscribe } from './ports';

// Rastreador único de escrituras sin confirmar (006 tech §3). Alimenta el aviso
// "Cambios sin sincronizar" (OFF-A4), el banner de rechazo (OFF-A5), la
// confirmación de logout y el bloqueo de eliminar cuenta (spec 002).

export type PendingTracker = {
  /** +1 ahora; −1 cuando `synced` resuelve o rechaza. */
  track(synced: Promise<void>): void;
  count(): number;
  subscribe(listener: (count: number) => void): Unsubscribe;
  /** Al rechazar: el AppError recibido, o SYNC_FAILED si llegó otra cosa. */
  onError(listener: (error: AppError) => void): Unsubscribe;
  /**
   * Conteo a 0 y olvida lo anterior: lo que resuelva o rechace después no cuenta
   * ni avisa error. Tras logout o baja (002 plan, decisión 8).
   */
  reset(): void;
};

export function createPendingTracker(): PendingTracker {
  let pending = 0;
  // Cada reset abre una generación nueva; las promesas de antes quedan huérfanas.
  let generation = 0;
  const countListeners = new Set<(count: number) => void>();
  const errorListeners = new Set<(error: AppError) => void>();

  const changeBy = (delta: number) => {
    pending += delta;
    for (const listener of countListeners) listener(pending);
  };

  return {
    track(synced) {
      const mine = generation;
      changeBy(1);
      synced.then(
        () => {
          if (mine === generation) changeBy(-1);
        },
        (reason: unknown) => {
          if (mine !== generation) return;
          changeBy(-1);
          const error = isAppError(reason) ? reason : new AppError('SYNC_FAILED');
          for (const listener of errorListeners) listener(error);
        },
      );
    },
    count: () => pending,
    subscribe(listener) {
      countListeners.add(listener);
      return () => countListeners.delete(listener);
    },
    onError(listener) {
      errorListeners.add(listener);
      return () => errorListeners.delete(listener);
    },
    reset() {
      generation += 1;
      changeBy(-pending);
    },
  };
}
