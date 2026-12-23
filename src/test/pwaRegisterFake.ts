// Doble de `virtual:pwa-register/react` (alias en vitest.config.ts). El módulo real
// lo genera vite-plugin-pwa al construir y no existe fuera de Vite. Que exista es lo
// que permite probar que el aviso de versión está conectado al service worker.
import { useState } from 'react';
import { vi } from 'vitest';

/** Cada llamada a `updateServiceWorker`, con su argumento. */
export const updateCalls: (boolean | undefined)[] = [];

/** `registration.update()`: preguntarle al servidor si hay otra versión. */
export const checkForUpdate = vi.fn(async () => {});

let startsWithNewVersion = false;
let setNeedRefresh: ((value: boolean) => void) | null = null;

export function configureRegisterSW({ needRefresh }: { needRefresh: boolean }): void {
  startsWithNewVersion = needRefresh;
}

export function resetRegisterSW(): void {
  startsWithNewVersion = false;
  setNeedRefresh = null;
  updateCalls.length = 0;
  checkForUpdate.mockReset().mockResolvedValue(undefined);
}

/** El SW encontró (otra) versión nueva: el plugin vuelve a poner needRefresh en true. */
export function announceNewVersion(): void {
  setNeedRefresh?.(true);
}

type Options = {
  onRegisteredSW?: (url: string, registration: ServiceWorkerRegistration | undefined) => void;
};

export function useRegisterSW({ onRegisteredSW }: Options = {}) {
  // Una vez, como el real: el registro se hace en el estado inicial.
  useState(() => {
    onRegisteredSW?.('/sw.js', {
      // Promesa propia: `vi.fn` marca como atendidas las que devuelve, y un rechazo
      // sin `catch` en la app pasaría inadvertido.
      update: async () => {
        await checkForUpdate();
      },
    } as unknown as ServiceWorkerRegistration);
  });
  const needRefresh = useState(startsWithNewVersion);
  setNeedRefresh = needRefresh[1];
  const offlineReady = useState(false);
  return {
    needRefresh,
    offlineReady,
    updateServiceWorker: async (reloadPage?: boolean) => {
      updateCalls.push(reloadPage);
    },
  };
}
