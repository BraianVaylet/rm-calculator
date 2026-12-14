import { deleteApp } from 'firebase/app';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { disableNetwork, enableNetwork } from 'firebase/firestore';
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';
import { initFirebase } from '../../src/data/firebase/app';
import { DEMO_PROJECT_ID } from '../../src/data/firebase/config';
import { createExercisesRepository } from '../../src/data/firebase/exercisesRepository';
import type { ExerciseDetail, ExercisesRepository, Unsubscribe } from '../../src/data/ports';
import type { ExerciseListItem } from '../../src/domain/models';
import { nextEmission } from '../../src/test/contracts/dataContract';
import { emulatorAdmin } from './emulatorAdmin';

// 006 tech §2: ninguna escritura espera al servidor. Sin red, `value` llega
// igual, los observadores ven el cambio con `pending: true` y `synced` resuelve
// cuando vuelve la señal.
const services = initFirebase(
  { mode: 'emulators', projectId: DEMO_PROJECT_ID },
  { cache: 'memory' },
);
const admin = emulatorAdmin(services);

let repo: ExercisesRepository;
let keepAlive: Unsubscribe[] = [];

beforeEach(async () => {
  const email = `atleta-${crypto.randomUUID()}@example.com`;
  const { user } = await createUserWithEmailAndPassword(services.auth, email, 'secreto-123');
  repo = createExercisesRepository(services, user.uid);
});

afterEach(async () => {
  for (const off of keepAlive) off();
  keepAlive = [];
  await enableNetwork(services.db);
});

afterAll(async () => {
  await admin.clearFirestore();
  await deleteApp(services.app);
});

const watchListPending = () =>
  nextEmission<ExerciseListItem[]>(
    (d, e) => repo.watchList(d, e),
    (items, meta) => items.length === 1 && meta.pending,
  );

describe('ExercisesRepository sin conexión', () => {
  it('create devuelve el id sin red, se ve como pendiente y sincroniza al volver', async () => {
    // Un observador activo, como la lista abierta en la app.
    keepAlive.push(
      repo.watchList(
        () => {},
        () => {},
      ),
    );
    await disableNetwork(services.db);

    const pending = watchListPending();
    const { value: id, synced } = await repo.create({
      name: 'Back squat',
      gimnastico: false,
      observacion: null,
      dolor: false,
      entry: { rmKg: 100, date: '2026-06-10' },
    });
    expect(id).not.toBe('');
    expect((await pending).value[0]).toMatchObject({ id, currentRm: { rmKg: 100 } });

    let done = false;
    void synced.then(() => {
      done = true;
    });
    await new Promise((r) => setTimeout(r, 300));
    expect(done).toBe(false);

    await enableNetwork(services.db);
    await expect(synced).resolves.toBeUndefined();
  });

  // REG-A8: la vigente se recalcula y la Home la lee de `current`.
  it('addEntry y removeEntry sin red leen la caché y recalculan current', async () => {
    const { value: id, synced } = await repo.create({
      name: 'Clean',
      gimnastico: false,
      observacion: null,
      dolor: false,
      entry: { rmKg: 80, date: '2026-01-10' },
    });
    await synced;
    // El detalle abierto mantiene en caché el ejercicio y sus registros.
    keepAlive.push(
      repo.watchDetail(
        id,
        () => {},
        () => {},
      ),
    );
    await nextEmission<ExerciseDetail | null>(
      (d, e) => repo.watchDetail(id, d, e),
      (x) => x != null,
    );
    await disableNetwork(services.db);

    const { value: entryId } = await repo.addEntry(id, { rmKg: 90, date: '2026-03-01' });
    const pendingDetail = await nextEmission<ExerciseDetail | null>(
      (d, e) => repo.watchDetail(id, d, e),
      (x) => x?.entries.length === 2,
    );
    expect(pendingDetail.meta.pending).toBe(true);
    expect(pendingDetail.value?.entries[0]?.id).toBe(entryId);

    // Mientras está pendiente, su createdAt es la hora de la escritura y no
    // cambia entre emisiones (el orden en pantalla no salta).
    await new Promise((r) => setTimeout(r, 50));
    const again = await nextEmission<ExerciseDetail | null>(
      (d, e) => repo.watchDetail(id, d, e),
      (x) => x?.entries.length === 2,
    );
    expect(again.value?.entries[0]?.createdAt).toBe(pendingDetail.value?.entries[0]?.createdAt);
    const after = await nextEmission<ExerciseListItem[]>(
      (d, e) => repo.watchList(d, e),
      (items) => items[0]?.currentRm?.rmKg === 90,
    );
    expect(after.meta.pending).toBe(true);

    await repo.removeEntry(id, entryId);
    const back = await nextEmission<ExerciseListItem[]>(
      (d, e) => repo.watchList(d, e),
      (items) => items[0]?.currentRm?.rmKg === 80,
    );
    expect(back.value[0]?.currentRm).toEqual({ rmKg: 80, date: '2026-01-10' });
  });
});

describe('Ejercicios del catálogo sin conexión (DATA-10)', () => {
  const backSq = { id: 'back-sq', name: 'Back SQ', gimnastico: false, observacion: null };

  /** Solo la lista abierta: el vínculo nunca estuvo en la caché. */
  const openListOffline = async (predicate: (items: ExerciseListItem[]) => boolean) => {
    keepAlive.push(
      repo.watchList(
        () => {},
        () => {},
      ),
    );
    await nextEmission<ExerciseListItem[]>((d, e) => repo.watchList(d, e), predicate);
    await disableNetwork(services.db);
  };

  beforeEach(async () => {
    await admin.clearFirestore();
  });

  it('el primer registro sin red crea el vínculo: value al instante y sincroniza (CAT-A9)', async () => {
    await admin.putCatalogItem({ ...backSq, deleted: false });
    await openListOffline((items) => items.length === 1);

    const { value: entryId, synced } = await repo.addEntry('back-sq', {
      rmKg: 100,
      date: '2026-06-10',
    });
    expect(entryId).not.toBe('');
    const pending = await nextEmission<ExerciseListItem[]>(
      (d, e) => repo.watchList(d, e),
      (items) => items[0]?.currentRm?.rmKg === 100,
    );
    expect(pending.meta.pending).toBe(true);
    expect(pending.value[0]).toMatchObject({ id: 'back-sq', source: 'catalog' });

    await enableNetwork(services.db);
    await expect(synced).resolves.toBeUndefined();
  });

  it('Conservar un huérfano funciona sin red (DATA-10)', async () => {
    await admin.putCatalogItem({ ...backSq, deleted: false });
    const { synced: first } = await repo.addEntry('back-sq', { rmKg: 100, date: '2026-06-10' });
    await first;
    await admin.putCatalogItem({ ...backSq, deleted: true });
    await openListOffline((items) => items[0]?.orphaned === true);

    const { synced } = await repo.keepOrphan('back-sq');
    const own = await nextEmission<ExerciseListItem[]>(
      (d, e) => repo.watchList(d, e),
      (items) => items[0]?.source === 'own',
    );
    expect(own.value[0]).toMatchObject({ name: 'Back SQ', currentRm: { rmKg: 100 } });

    await enableNetwork(services.db);
    await expect(synced).resolves.toBeUndefined();
  });
});
