import { deleteApp, initializeApp } from 'firebase/app';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import {
  connectFirestoreEmulator,
  disableNetwork,
  enableNetwork,
  initializeFirestore,
  memoryLocalCache,
  waitForPendingWrites,
} from 'firebase/firestore';
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createAccessRepository } from '../../src/data/firebase/accessRepository';
import { createAccountRepository } from '../../src/data/firebase/accountRepository';
import { initFirebase } from '../../src/data/firebase/app';
import { DEMO_PROJECT_ID } from '../../src/data/firebase/config';
import type { AppError } from '../../src/domain/errors';
import { runAccessContract } from '../../src/test/contracts/accessContract';
import { emulatorAdmin } from './emulatorAdmin';

// DATA-19 contra los emuladores, con las reglas reales.
const services = initFirebase(
  { mode: 'emulators', projectId: DEMO_PROJECT_ID },
  { cache: 'memory' },
);
const { clearFirestore, markAdmin } = emulatorAdmin(services);
const account = createAccountRepository(services);
const access = createAccessRepository(services);

const PASSWORD = crypto.randomUUID();
const TODAY = '2026-06-10';

async function signUp() {
  await signOut(services.auth);
  const email = `atleta-${crypto.randomUUID()}@example.com`;
  const { user } = await createUserWithEmailAndPassword(services.auth, email, PASSWORD);
  return { uid: user.uid, email };
}

afterAll(async () => {
  // El código es global: publicado, dejaría sin catálogo a los tests que corren después.
  await clearFirestore();
  await deleteApp(services.app);
});

runAccessContract('Firebase (emuladores)', async () => {
  await clearFirestore();
  const { uid } = await signUp();
  await markAdmin(uid);
  return { account, access, uid };
});

describe('AccessRepository sobre Firestore', () => {
  let uid: string;
  let email: string;

  /** El profe publica desde su cuenta y la sesión vuelve a ser la de un atleta nuevo. */
  beforeEach(async () => {
    await clearFirestore();
    const coach = await signUp();
    await markAdmin(coach.uid);
    await access.publish({ code: 'ABC23D' });
    ({ uid, email } = await signUp());
    await account.ensureSeeded(uid, 'Atleta', TODAY);
  });

  afterEach(async () => {
    await enableNetwork(services.db);
  });

  it('ACC-A8: un atleta carga el código pero nunca lo lee ni publica otro', async () => {
    await access.redeem(uid, 'ABC23D');
    expect(await access.status(uid)).toEqual({ state: 'granted' });
    await expect(access.published()).rejects.toMatchObject({ code: 'ERROR' });
    await expect(access.publish({ code: 'XYZ789' })).rejects.toMatchObject({ code: 'ERROR' });
  });

  it('ACC-A5: cargado en un dispositivo, vale en otro', async () => {
    await access.redeem(uid, 'ABC23D');
    // Sin caché ni sesión: lo mismo que entrar desde otro teléfono.
    await signOut(services.auth);
    await services.clearLocalData();
    await signInWithEmailAndPassword(services.auth, email, PASSWORD);
    expect(await access.status(uid)).toEqual({ state: 'granted' });
  });

  it('ACC-A15: sin señal el alias cambia al instante y se sincroniza después', async () => {
    await account.getProfile(uid);
    await disableNetwork(services.db);
    const { synced } = await account.updateAlias(uid, 'Otro alias');
    await enableNetwork(services.db);
    await synced;
    expect(await account.getProfile(uid)).toMatchObject({ alias: 'Otro alias' });
  });
});

// `disableNetwork` no sirve acá: corta las escuchas, pero las transacciones y los conteos van
// por otra conexión y llegan igual. Un puerto cerrado es lo más parecido a no tener señal.
describe('AccessRepository sin señal', () => {
  const app = initializeApp({ projectId: DEMO_PROJECT_ID, apiKey: 'demo' }, 'sin-senal');
  const db = initializeFirestore(app, { localCache: memoryLocalCache() });
  connectFirestoreEmulator(db, '127.0.0.1', 1);
  const offline = createAccessRepository({ db });

  afterAll(async () => {
    await deleteApp(app);
  });

  it('ACC-A4, A6 y A11: todo rechaza con NETWORK y no queda nada pendiente', async () => {
    const results = await Promise.all(
      [
        offline.status('u1'),
        offline.published(),
        offline.enabledCount(1),
        offline.redeem('u1', 'ABC23D'),
        offline.publish({ code: 'ABC23D' }),
      ].map((work) =>
        work.then(
          () => 'resolvió',
          (error: AppError) => error.code,
        ),
      ),
    );
    expect(results).toEqual(['NETWORK', 'NETWORK', 'NETWORK', 'NETWORK', 'NETWORK']);
    // Con una escritura en cola, esto esperaría a la red.
    await expect(
      Promise.race([
        waitForPendingWrites(db).then(() => 'nada pendiente'),
        new Promise((r) => setTimeout(r, 1000, 'hay algo en cola')),
      ]),
    ).resolves.toBe('nada pendiente');
  });
});
