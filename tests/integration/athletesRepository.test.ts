import { deleteApp } from 'firebase/app';
import { createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { disableNetwork, enableNetwork } from 'firebase/firestore';
import { afterAll, describe, expect, it } from 'vitest';
import { createAccessRepository } from '../../src/data/firebase/accessRepository';
import { createAccountRepository } from '../../src/data/firebase/accountRepository';
import { initFirebase } from '../../src/data/firebase/app';
import { createAthletesRepository } from '../../src/data/firebase/athletesRepository';
import { createCatalogSource } from '../../src/data/firebase/catalogSource';
import { DEMO_PROJECT_ID } from '../../src/data/firebase/config';
import { createExercisesRepository } from '../../src/data/firebase/exercisesRepository';
import { createLocalSnapshot, createMemoryStorage } from '../../src/data/localSnapshot';
import { emulatorAdmin } from './emulatorAdmin';

// DATA-14, DATA-15, MEJ-A10, A11, A13: el profe lee los datos de los atletas con las
// reglas reales: la lista sin registros y los registros de uno solo.
// Los atletas escriben con su sesión; después entra el profe y consulta.
const services = initFirebase(
  { mode: 'emulators', projectId: DEMO_PROJECT_ID },
  { cache: 'memory' },
);
const { clearFirestore, markAdmin, putCatalogItem, patchSilently, publishCode } =
  emulatorAdmin(services);

async function signUp(prefix: string) {
  await signOut(services.auth);
  const email = `${prefix}-${crypto.randomUUID()}@example.com`;
  const { user } = await createUserWithEmailAndPassword(services.auth, email, 'secreto-123');
  return user.uid;
}

async function athleteWith(alias: string, work: (uid: string) => Promise<unknown>) {
  const uid = await signUp(alias.toLowerCase());
  await createAccountRepository(services).ensureSeeded(uid, alias, '2026-12-01');
  await work(uid);
  return uid;
}

afterAll(async () => {
  await clearFirestore();
  await deleteApp(services.app);
});

describe('AthletesRepository sobre Firestore (MEJ-A10, A11, A13)', () => {
  it('MEJ-A13: el profe lista a los activos y carga las marcas de uno con nombres del catálogo', async () => {
    await clearFirestore();
    await putCatalogItem({
      id: 'back-squat',
      name: 'Back squat',
      gimnastico: false,
      observacion: null,
      deleted: false,
    });
    const ana = await athleteWith('Ana', async (uid) => {
      const repo = createExercisesRepository(services, uid);
      const { value: id } = await repo.create({
        name: 'Zercher',
        gimnastico: false,
        observacion: null,
        dolor: false,
        entry: { rmKg: 80, reps: null, date: '2026-10-01', comment: null },
      });
      await (await repo.addEntry(id, { rmKg: 90, reps: null, date: '2026-11-01', comment: null }))
        .synced;
      await (
        await repo.addEntry('back-squat', {
          rmKg: 120,
          reps: null,
          date: '2026-11-15',
          comment: null,
        })
      ).synced;
    });
    // Sin marcas: no es un atleta activo.
    await athleteWith('Beto', async () => {});

    const profe = await signUp('profe');
    await markAdmin(profe);
    const repo = createAthletesRepository(services);

    const before = Date.now();
    const list = await repo.list(profe);
    expect(list.data.athletes).toEqual([
      { uid: ana, alias: 'Ana', lastMarkDate: '2026-11-15', exerciseCount: 2 },
    ]);
    // LEC-A6: «Por ejercicio» sale de la misma lectura; el propio de Ana no aparece (LEC-A3).
    expect(list.data.exercises).toEqual([
      {
        id: 'back-squat',
        name: 'Back squat',
        gimnastico: false,
        marks: [{ uid: ana, alias: 'Ana', value: 120, date: '2026-11-15' }],
      },
    ]);
    const { data: exercises, readAt } = await repo.load(ana);
    // ATL-A7: cada lectura lleva su instante, para «Última actualización».
    expect(list.readAt).toBeGreaterThanOrEqual(before);
    expect(readAt).toBeGreaterThanOrEqual(list.readAt);
    expect(exercises.map((e) => [e.name, e.current.value, e.entries.length])).toEqual([
      ['Back squat', 120, 1],
      ['Zercher', 90, 2],
    ]);
  });

  it('ACC-A12, A13: con un código publicado, solo cuentan los que lo cargaron', async () => {
    await clearFirestore();
    const withMark = async (uid: string) => {
      await (
        await createExercisesRepository(services, uid).create({
          name: 'Zercher',
          gimnastico: false,
          observacion: null,
          dolor: false,
          entry: { rmKg: 80, reps: null, date: '2026-10-01', comment: null },
        })
      ).synced;
    };
    await publishCode('BOX234', 7);
    const ana = await athleteWith('Ana', async (uid) => {
      await createAccessRepository(services).redeem(uid, 'BOX234');
      await withMark(uid);
    });
    const beto = await athleteWith('Beto', withMark);
    const profe = await signUp('profe');
    await markAdmin(profe);

    const { data } = await createAthletesRepository(services).list(profe);
    expect(data.athletes.map((a) => a.uid)).toEqual([ana]);
    expect(data.access).toEqual({
      version: 7,
      members: [
        { uid: ana, alias: 'Ana', enabled: true },
        { uid: beto, alias: 'Beto', enabled: false },
      ],
    });
  });

  it('LEC-A7: «Atletas» también usa el catálogo guardado: no lo vuelve a leer entero', async () => {
    await clearFirestore();
    await putCatalogItem({
      id: 'back-squat',
      name: 'Back squat',
      gimnastico: false,
      observacion: null,
      deleted: false,
    });
    const ana = await athleteWith('Ana', async (uid) => {
      const { synced } = await createExercisesRepository(services, uid).addEntry('back-squat', {
        rmKg: 120,
        reps: null,
        date: '2026-11-15',
        comment: null,
      });
      await synced;
    });
    const profe = await signUp('profe');
    await markAdmin(profe);
    const copies = createLocalSnapshot(createMemoryStorage());
    const repo = createAthletesRepository(services, createCatalogSource(services, copies));
    expect((await repo.list(profe)).data.athletes).toHaveLength(1);

    // Un cambio que la app nunca hace, sin `updatedAt`: si se ve, es que se releyó.
    await patchSilently('catalog/back-squat', { name: { stringValue: 'Leído de nuevo' } });
    expect((await repo.load(ana)).data.map((e) => e.name)).toEqual(['Back squat']);
  });

  it('ATL-A6: sin señal «Atletas» rechaza con NETWORK en lugar de devolver la caché', async () => {
    await clearFirestore();
    const ana = await athleteWith('Ana', async (uid) => {
      const created = await createExercisesRepository(services, uid).create({
        name: 'Zercher',
        gimnastico: false,
        observacion: null,
        dolor: false,
        entry: { rmKg: 80, reps: null, date: '2026-10-01', comment: null },
      });
      await created.synced;
    });
    const profe = await signUp('profe');
    await markAdmin(profe);
    const repo = createAthletesRepository(services);
    // Con red: la caché queda con datos, que es justo lo que no debe mostrarse sin señal.
    expect((await repo.list(profe)).data.athletes).toHaveLength(1);
    await repo.load(ana);

    await disableNetwork(services.db);
    try {
      await expect(repo.list(profe)).rejects.toMatchObject({ code: 'NETWORK' });
      await expect(repo.load(ana)).rejects.toMatchObject({ code: 'NETWORK' });
    } finally {
      await enableNetwork(services.db);
    }
  });

  it('MEJ-A11: un atleta no puede cargar las estadísticas de otros', async () => {
    await clearFirestore();
    const other = await athleteWith('Ana', async () => {});
    const uid = await signUp('atleta');
    const repo = createAthletesRepository(services);
    await expect(repo.list(uid)).rejects.toMatchObject({ code: expect.any(String) });
    await expect(repo.load(other)).rejects.toMatchObject({ code: expect.any(String) });
  });
});
