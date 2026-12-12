import { pendingAccount, pendingExercises } from '../pending';
import type { Repositories } from '../RepositoriesContext';
import { type FirebaseServices, getFirebase } from './app';
import { createAuthService } from './authService';

// Raíz de composición de los adaptadores Firebase. Cuenta y ejercicios siguen
// provisorios hasta DATA-5 y DATA-6.

/** La PWA corre instalada: display-mode standalone, o `navigator.standalone` en iOS. */
export function isStandaloneDisplay(): boolean {
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return window.matchMedia('(display-mode: standalone)').matches || iosStandalone;
}

export function createFirebaseRepositories(
  services: FirebaseServices = getFirebase(),
): Repositories {
  return {
    auth: createAuthService({
      auth: services.auth,
      clearLocalData: () => services.clearLocalData(),
      isStandalone: isStandaloneDisplay,
    }),
    account: pendingAccount,
    exercises: () => pendingExercises,
  };
}
