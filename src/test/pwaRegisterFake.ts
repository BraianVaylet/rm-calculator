// Doble de `virtual:pwa-register/react` (alias en vitest.config.ts). El módulo real
// lo genera vite-plugin-pwa al construir y no existe fuera de Vite. Que exista es lo
// que permite probar que el aviso de versión está conectado al service worker.
import { useState } from 'react';

/** Cada llamada a `updateServiceWorker`, con su argumento. */
export const updateCalls: (boolean | undefined)[] = [];

let startsWithNewVersion = false;
let setNeedRefresh: ((value: boolean) => void) | null = null;

export function configureRegisterSW({ needRefresh }: { needRefresh: boolean }): void {
  startsWithNewVersion = needRefresh;
}

export function resetRegisterSW(): void {
  startsWithNewVersion = false;
  setNeedRefresh = null;
  updateCalls.length = 0;
}

/** El SW encontró (otra) versión nueva: el plugin vuelve a poner needRefresh en true. */
export function announceNewVersion(): void {
  setNeedRefresh?.(true);
}

export function useRegisterSW() {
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
