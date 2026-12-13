import { deleteApp } from 'firebase/app';
import { createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { disableNetwork, enableNetwork } from 'firebase/firestore';
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { createAccountRepository } from '../../src/data/firebase/accountRepository';
import { initFirebase } from '../../src/data/firebase/app';
import { createCatalogRepository } from '../../src/data/firebase/catalogRepository';
import { DEMO_PROJECT_ID, EMULATORS } from '../../src/data/firebase/config';
import type { CatalogItem } from '../../src/domain/models';
import { runCatalogContract } from '../../src/test/contracts/catalogContract';
import { nextEmission } from '../../src/test/contracts/dataContract';

// DATA-9: el adaptador de Firebase cumple el contrato del catálogo contra los
// emuladores y con las reglas reales (R6, R7). El catálogo es una colección global:
// cada test arranca con Firestore vacío (los archivos de este proyecto corren de a uno).
const services = initFirebase(
  { mode: 'emulators', projectId: DEMO_PROJECT_ID },
  { cache: 'memory' },
);
const firestoreApi = `http://${EMULATORS.firestore.host}:${EMULATORS.firestore.port}`;
const documents = `/projects/${DEMO_PROJECT_ID}/databases/(default)/documents`;

/**
 * Vacía Firestore del emulador (API del emulador, sin reglas) y la caché local del
 * cliente: si no, el primer snapshot traería ítems de un test anterior.
 */
async function clearFirestore() {
  const res = await fetch(`${firestoreApi}/emulator/v1${documents}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(`No se pudo vaciar Firestore: ${res.status}`);
  await services.clearLocalData();
}

/** Lo que el autor hace a mano en la consola: crear `admins/{uid}`. */
async function markAdmin(uid: string) {
  const res = await fetch(`${firestoreApi}/v1${documents}/admins/${uid}`, {
    method: 'PATCH',
    // «owner» saltea las reglas en el emulador (solo existe en el emulador).
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: {} }),
  });
  if (!res.ok) throw new Error(`No se pudo marcar admin: ${res.status}`);
}

async function signUp(prefix: string) {
  await signOut(services.auth);
  const email = `${prefix}-${crypto.randomUUID()}@example.com`;
  const { user } = await createUserWithEmailAndPassword(services.auth, email, 'secreto-123');
  return user.uid;
}

afterEach(async () => {
  await enableNetwork(services.db);
});

afterAll(async () => {
  await deleteApp(services.app);
});

runCatalogContract('Firebase (emuladores)', async () => {
  await clearFirestore();
  const adminUid = await signUp('profe');
  await markAdmin(adminUid);
  return {
    adminUid,
    catalog: createCatalogRepository(services),
    account: createAccountRepository(services),
  };
});

describe('CatalogRepository sobre Firestore', () => {
  it('un atleta pregunta por sí mismo y no es admin', async () => {
    await clearFirestore();
    const uid = await signUp('atleta');
    expect(await createAccountRepository(services).isAdmin(uid)).toBe(false);
  });

  it('un atleta no puede escribir el catálogo: synced rechaza con SYNC_FAILED (CAT-A17)', async () => {
    await clearFirestore();
    await signUp('atleta');
    const { synced } = await createCatalogRepository(services).create({
      name: 'Snatch',
      gimnastico: false,
      observacion: null,
    });
    await expect(synced).rejects.toMatchObject({ code: 'SYNC_FAILED' });
  });

  it('el admin crea sin señal: value al instante, pendiente, y sincroniza al volver', async () => {
    await clearFirestore();
    const adminUid = await signUp('profe');
    await markAdmin(adminUid);
    const catalog = createCatalogRepository(services);
    const keepAlive = catalog.watch(
      () => {},
      () => {},
    );
    await disableNetwork(services.db);

    const pending = nextEmission<CatalogItem[]>(
      (d, e) => catalog.watch(d, e),
      (items, meta) => items.length === 1 && meta.pending,
    );
    const { value: id, synced } = await catalog.create({
      name: 'Snatch',
      gimnastico: false,
      observacion: null,
    });
    expect((await pending).value[0]?.id).toBe(id);

    await enableNetwork(services.db);
    await synced;
    keepAlive();
  });
});
