import { isStandaloneDisplay } from '../../lib/pwaInstall';
import { browserStorage, createLocalSnapshot } from '../localSnapshot';
import { createPendingTracker } from '../pendingTracker';
import type { Repositories } from '../RepositoriesContext';
import { trackAccountWrites, trackCatalogWrites, trackWrites } from '../trackWrites';
import { createAccessRepository } from './accessRepository';
import { createAccountRepository } from './accountRepository';
import { type FirebaseServices, getFirebase } from './app';
import { createAthletesRepository } from './athletesRepository';
import { createAuthService } from './authService';
import { createCatalogRepository } from './catalogRepository';
import { createCatalogSource } from './catalogSource';
import { createExercisesRepository } from './exercisesRepository';

// Raíz de composición: la app usa los adaptadores de Firebase para los tres puertos.

export function createFirebaseRepositories(
  services: FirebaseServices = getFirebase(),
): Repositories {
  const pending = createPendingTracker();
  const snapshot = createLocalSnapshot(browserStorage());
  // DATA-22: una sola fuente del catálogo, con la copia del dispositivo.
  const catalog = createCatalogSource(services, snapshot);
  return {
    auth: createAuthService({
      auth: services.auth,
      // "Reset equivalente" de 002 tech §1.4: además de Firestore, el tracker.
      clearLocalData: async () => {
        try {
          await services.clearLocalData();
        } finally {
          pending.reset();
          // MEJ-A8: tampoco queda la copia local de la sesión ni de los datos.
          snapshot.clear();
        }
      },
      isStandalone: isStandaloneDisplay,
    }),
    account: trackAccountWrites(createAccountRepository(services), pending),
    access: createAccessRepository(services),
    // MEJ-A7: la copia local va debajo del tracker; solo intercepta lecturas.
    exercises: (uid) =>
      trackWrites(
        snapshot.wrapExercises(
          uid,
          createExercisesRepository(services, uid, { copies: snapshot, catalog }),
        ),
        pending,
      ),
    catalog: trackCatalogWrites(createCatalogRepository(services, catalog), pending),
    // ATL-A7: «Atletas» lee del servidor una vez por día; el resto sale de la copia local.
    athletes: snapshot.wrapAthletes(createAthletesRepository(services, catalog)),
    pending,
    snapshot,
  };
}
