import { type FirebaseApp, initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import { type Auth, connectAuthEmulator, getAuth } from 'firebase/auth';
import {
  connectFirestoreEmulator,
  type Firestore,
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import { EMULATORS, type FirebaseEnv, parseFirebaseEnv } from './config';

// Inicialización del SDK (DATA-2, 006 tech §1). Los adaptadores reciben estos
// servicios; ningún otro módulo de la app importa firebase/*.

export type FirebaseServices = { app: FirebaseApp; auth: Auth; db: Firestore };

type InitOptions = {
  /** `persistent` (app: IndexedDB multi-pestaña, sobrevive recargas) o `memory` (tests en Node). */
  cache?: 'persistent' | 'memory';
};

export function initFirebase(
  env: FirebaseEnv,
  { cache = 'persistent' }: InitOptions = {},
): FirebaseServices {
  const app =
    env.mode === 'emulators'
      ? initializeApp({
          projectId: env.projectId,
          apiKey: 'demo-api-key',
          authDomain: `${env.projectId}.firebaseapp.com`,
        })
      : initializeApp(env.options);

  // App Check antes que los servicios, para que sus primeras llamadas ya lleven token.
  if (env.mode === 'production') {
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(env.appCheckSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
  }

  const auth = getAuth(app);
  const db = initializeFirestore(app, {
    localCache:
      cache === 'persistent'
        ? persistentLocalCache({ tabManager: persistentMultipleTabManager() })
        : memoryLocalCache(),
  });

  if (env.mode === 'emulators') {
    connectAuthEmulator(auth, EMULATORS.auth, { disableWarnings: true });
    connectFirestoreEmulator(db, EMULATORS.firestore.host, EMULATORS.firestore.port);
  }

  return { app, auth, db };
}

let services: FirebaseServices | undefined;

/** Servicios de la app según import.meta.env; se inicializan una sola vez. */
export function getFirebase(): FirebaseServices {
  services ??= initFirebase(parseFirebaseEnv(import.meta.env, { dev: import.meta.env.DEV }));
  return services;
}
