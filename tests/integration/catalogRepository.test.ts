import { deleteApp } from 'firebase/app';
import { createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { disableNetwork, enableNetwork } from 'firebase/firestore';
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { createAccountRepository } from '../../src/data/firebase/accountRepository';
import { initFirebase } from '../../src/data/firebase/app';
import { createCatalogRepository } from '../../src/data/firebase/catalogRepository';
import { DEMO_PROJECT_ID } from '../../src/data/firebase/config';
import { createExercisesRepository } from '../../src/data/firebase/exercisesRepository';
import type { CatalogItem, ExerciseListItem } from '../../src/domain/models';
import { runCatalogContract } from '../../src/test/contracts/catalogContract';
import { nextEmission } from '../../src/test/contracts/dataContract';
import { emulatorAdmin } from './emulatorAdmin';

// DATA-9: el adaptador de Firebase cumple el contrato del catálogo contra los
// emuladores y con las reglas reales (R6, R7). El catálogo es una colección global:
// cada test arranca con Firestore vacío (los archivos de este proyecto corren de a uno).
const services = initFirebase(
  { mode: 'emulators', projectId: DEMO_PROJECT_ID },
  { cache: 'memory' },
);
const { clearFirestore, markAdmin, putCatalogItem } = emulatorAdmin(services);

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
  await clearFirestore();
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

  it('lo que cambia el profe aparece en la lista abierta del atleta (CAT-A12)', async () => {
    await clearFirestore();
    await putCatalogItem({
      id: 'back-sq',
      name: 'Back SQ',
      gimnastico: false,
      observacion: null,
      deleted: false,
    });
    const uid = await signUp('atleta');
    const exercises = createExercisesRepository(services, uid);
    await nextEmission<ExerciseListItem[]>(
      (d, e) => exercises.watchList(d, e),
      (items) => items.length === 1,
    );

    // El atleta tiene la lista abierta; el profe edita desde otro dispositivo y da de alta otro.
    const changed = nextEmission<ExerciseListItem[]>(
      (d, e) => exercises.watchList(d, e),
      (items) => items.length === 2 && items[0]?.name === 'Back Squat',
    );
    await putCatalogItem({
      id: 'back-sq',
      name: 'Back Squat',
      gimnastico: true,
      observacion: 'Barra alta',
      deleted: false,
    });
    await putCatalogItem({
      id: 'snatch',
      name: 'Snatch',
      gimnastico: false,
      observacion: null,
      deleted: false,
    });
    const { value } = await changed;
    expect(value[0]).toMatchObject({
      gimnastico: true,
      observacion: 'Barra alta',
      source: 'catalog',
    });
    expect(value[1]).toMatchObject({ id: 'snatch', source: 'catalog' });
  });
});
