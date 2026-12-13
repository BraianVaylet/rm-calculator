import { createPendingTracker } from '../pendingTracker';
import type { Repositories } from '../RepositoriesContext';
import { trackWrites } from '../trackWrites';
import { createAccountRepository } from './accountRepository';
import { type FirebaseServices, getFirebase } from './app';
import { createAuthService } from './authService';
import { createExercisesRepository } from './exercisesRepository';

// Raíz de composición: la app usa los adaptadores de Firebase para los tres puertos.

/** La PWA corre instalada: display-mode standalone, o `navigator.standalone` en iOS. */
export function isStandaloneDisplay(): boolean {
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return window.matchMedia('(display-mode: standalone)').matches || iosStandalone;
}

export function createFirebaseRepositories(
  services: FirebaseServices = getFirebase(),
): Repositories {
  const pending = createPendingTracker();
  return {
    auth: createAuthService({
      auth: services.auth,
      // "Reset equivalente" de 002 tech §1.4: además de Firestore, el tracker.
      clearLocalData: async () => {
        try {
          await services.clearLocalData();
        } finally {
          pending.reset();
        }
      },
      isStandalone: isStandaloneDisplay,
    }),
    account: createAccountRepository(services),
    exercises: (uid) => trackWrites(createExercisesRepository(services, uid), pending),
    pending,
  };
}
