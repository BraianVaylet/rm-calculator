import { deleteApp } from 'firebase/app';
import { createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { afterAll, describe, expect, it } from 'vitest';
import { createAccountRepository } from '../../src/data/firebase/accountRepository';
import { initFirebase } from '../../src/data/firebase/app';
import { createAthletesRepository } from '../../src/data/firebase/athletesRepository';
import { DEMO_PROJECT_ID } from '../../src/data/firebase/config';
import { createExercisesRepository } from '../../src/data/firebase/exercisesRepository';
import { emulatorAdmin } from './emulatorAdmin';

// DATA-14, MEJ-A10, A11: el profe lee los datos de los atletas con las reglas reales.
// Los atletas escriben con su sesión; después entra el profe y consulta.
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

describe('AthletesRepository sobre Firestore (MEJ-A10, A11)', () => {
  it('MEJ-A10: el profe ve a los atletas activos con sus marcas y nombres del catálogo', async () => {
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
    const athletes = await createAthletesRepository(services).load(profe);

    expect(athletes.map((a) => [a.uid, a.alias])).toEqual([[ana, 'Ana']]);
    expect(athletes[0]?.exercises.map((e) => [e.name, e.current.value, e.entries.length])).toEqual([
      ['Back squat', 120, 1],
      ['Zercher', 90, 2],
    ]);
  });

  it('MEJ-A11: un atleta no puede cargar las estadísticas de otros', async () => {
    await clearFirestore();
    const uid = await signUp('atleta');
    await expect(createAthletesRepository(services).load(uid)).rejects.toMatchObject({
      code: expect.any(String),
    });
  });
});
