import { deleteApp, initializeApp } from 'firebase/app';
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import {
  connectFirestoreEmulator,
  disableNetwork,
  enableNetwork,
  getFirestore,
} from 'firebase/firestore';
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';
import { initFirebase } from '../../src/data/firebase/app';
import { createCatalogSource } from '../../src/data/firebase/catalogSource';
import { DEMO_PROJECT_ID, EMULATORS } from '../../src/data/firebase/config';
import { createExercisesRepository } from '../../src/data/firebase/exercisesRepository';
import {
  createLocalSnapshot,
  createMemoryStorage,
  type HistoryCopy,
  type LocalSnapshot,
} from '../../src/data/localSnapshot';
import type {
  ExerciseDetail,
  ExercisesRepository,
  SerieInput,
  Unsubscribe,
} from '../../src/data/ports';
import type { ExerciseListItem } from '../../src/domain/models';
import { nextEmission } from '../../src/test/contracts/dataContract';
import { emulatorAdmin } from './emulatorAdmin';

// DATA-23: el historial sale de lo guardado mientras el ejercicio no haya cambiado. Como en
// catalogSource.test.ts, un registro cambiado sin tocar el ejercicio (algo que la app nunca
// hace) delata si se volvió a leer.
const services = initFirebase(
  { mode: 'emulators', projectId: DEMO_PROJECT_ID },
  { cache: 'memory' },
);
const { clearFirestore, putCatalogItem, patchSilently } = emulatorAdmin(services);

const backSq = {
  id: 'back-sq',
  name: 'Back SQ',
  gimnastico: false,
  observacion: null,
  deleted: false,
};

let uid: string;
let email: string;
let copies: LocalSnapshot;
let phone: ExercisesRepository;
let keepAlive: Unsubscribe[] = [];

/** Un dispositivo: sus copias. Con `other`, lo mismo que hace el celular del atleta. */
const device = (local: LocalSnapshot) =>
  createExercisesRepository(services, uid, {
    copies: local,
    catalog: createCatalogSource(services, local),
  });

const sorted = (values: (number | null)[]) => [...values].sort((a, b) => (a ?? 0) - (b ?? 0));
const marks = (detail: ExerciseDetail | null) => (detail?.entries ?? []).map((e) => e.rmKg);

/** Abre el detalle hasta que muestre `expected` y la copia quede guardada, y lo cierra. */
async function visit(id: string, expected: number[], repo = phone, local = copies) {
  const off = repo.watchDetail(
    id,
    () => {},
    () => {},
  );
  await nextEmission<ExerciseDetail | null>(
    (d, e) => repo.watchDetail(id, d, e),
    (detail, meta) => !meta.pending && marks(detail).join() === expected.join(),
  );
  // La copia guarda las marcas como llegan, por id: el orden es de quien las muestra.
  await expect
    .poll(() => sorted(local.readHistory(uid, id)?.entries.map((e) => e.rmKg) ?? []))
    .toEqual(sorted(expected));
  off();
}

/** Lo que muestra el detalle después de darle tiempo a cualquier lectura. */
async function settled(id: string, repo = phone) {
  let last: ExerciseDetail | null = null;
  const off = repo.watchDetail(
    id,
    (detail) => {
      last = detail;
    },
    () => {},
  );
  await new Promise((r) => setTimeout(r, 400));
  off();
  return last as ExerciseDetail | null;
}

async function newExercise(rmKg = 80) {
  const { value: id, synced } = await phone.create({
    name: 'Clean',
    gimnastico: false,
    observacion: null,
    dolor: false,
    entry: { rmKg, date: '2026-01-10' },
  });
  await synced;
  return id;
}

/** Cambia el peso de un registro sin tocar el ejercicio. */
const changeSilently = (id: string, entryId: string) =>
  patchSilently(`users/${uid}/exercises/${id}/entries/${entryId}`, { rmKg: { integerValue: 999 } });

beforeEach(async () => {
  await clearFirestore();
  email = `atleta-${crypto.randomUUID()}@example.com`;
  const { user } = await createUserWithEmailAndPassword(services.auth, email, 'secreto-123');
  uid = user.uid;
  copies = createLocalSnapshot(createMemoryStorage());
  phone = device(copies);
});

afterEach(async () => {
  for (const off of keepAlive) off();
  keepAlive = [];
  await enableNetwork(services.db);
});

afterAll(async () => {
  await clearFirestore();
  await deleteApp(services.app);
});

describe('historial desde lo guardado (spec 017)', () => {
  it('LEC-A9: reabrir un ejercicio que no cambió no vuelve a leer sus marcas', async () => {
    const id = await newExercise(80);
    await visit(id, [80]);
    const [entry] = copies.readHistory(uid, id)?.entries ?? [];
    await changeSilently(id, entry?.id ?? '');
    expect(marks(await settled(id))).toEqual([80]);
    // Sin copia sí se lee: la prueba distingue los dos casos.
    expect(marks(await settled(id, device(createLocalSnapshot(null))))).toEqual([999]);
  });

  it('LEC-A9: una marca cargada, editada o borrada en otro dispositivo se ve al abrirlo', async () => {
    const id = await newExercise(80);
    await visit(id, [80]);
    const other = device(createLocalSnapshot(createMemoryStorage()));

    const added = await other.addEntry(id, { rmKg: 90, date: '2026-02-10' });
    await added.synced;
    await visit(id, [90, 80]);

    await (await other.updateEntry(id, added.value, { rmKg: 95, date: '2026-02-10' })).synced;
    await visit(id, [95, 80]);

    await (await other.removeEntry(id, added.value)).synced;
    await visit(id, [80]);
  });

  it('LEC-A9: guardar una marca con la copia al día no lee las anteriores', async () => {
    const id = await newExercise(80);
    await visit(id, [80]);
    const [entry] = copies.readHistory(uid, id)?.entries ?? [];
    await changeSilently(id, entry?.id ?? '');
    // La nueva es más vieja que la guardada: la vigente sale de comparar con la copia.
    await (await phone.addEntry(id, { rmKg: 70, date: '2025-12-01' })).synced;
    const { value } = await nextEmission<ExerciseListItem[]>(
      (d, e) => phone.watchList(d, e),
      (items, meta) => items.length === 1 && !meta.pending,
    );
    expect(value[0]?.currentRm).toEqual({ rmKg: 80, date: '2026-01-10' });
  });

  it('LEC-A9: con la copia vieja, guardar una marca tiene en cuenta las del otro dispositivo', async () => {
    const id = await newExercise(80);
    await visit(id, [80]);
    const other = device(createLocalSnapshot(createMemoryStorage()));
    await (await other.addEntry(id, { rmKg: 90, date: '2026-03-10' })).synced;
    await (await phone.addEntry(id, { rmKg: 85, date: '2026-02-10' })).synced;
    const { value } = await nextEmission<ExerciseListItem[]>(
      (d, e) => phone.watchList(d, e),
      (items, meta) => items.length === 1 && !meta.pending,
    );
    expect(value[0]?.currentRm).toEqual({ rmKg: 90, date: '2026-03-10' });
  });

  it('LEC-A9: después de guardar una marca propia, la copia se pone al día', async () => {
    const id = await newExercise(80);
    await visit(id, [80]);
    await (await phone.addEntry(id, { rmKg: 90, date: '2026-02-10' })).synced;
    await visit(id, [90, 80]);
  });

  it('LEC-A9: cambiar el nombre no pierde el historial', async () => {
    const id = await newExercise(80);
    await visit(id, [80]);
    await (await phone.rename(id, 'Clean & Jerk')).synced;
    const detail = await settled(id);
    expect(detail?.name).toBe('Clean & Jerk');
    expect(marks(detail)).toEqual([80]);
  });

  it('LEC-A10: con una marca sin sincronizar, el historial la incluye', async () => {
    const id = await newExercise(80);
    await visit(id, [80]);
    // El detalle abierto; la copia está al día, así que las marcas no se escuchan.
    const seen: { marks: (number | null)[]; pending: boolean }[] = [];
    keepAlive.push(
      phone.watchDetail(
        id,
        (detail, meta) => seen.push({ marks: marks(detail), pending: meta.pending }),
        () => {},
      ),
    );
    await expect.poll(() => seen.at(-1)).toEqual({ marks: [80], pending: false });
    // El dispositivo tiene las marcas en su caché, como cuando se leyeron.
    keepAlive.push(
      device(createLocalSnapshot(null)).watchDetail(
        id,
        () => {},
        () => {},
      ),
    );
    await new Promise((r) => setTimeout(r, 300));
    await disableNetwork(services.db);

    const { synced } = await phone.addEntry(id, { rmKg: 90, date: '2026-02-10' });
    await expect.poll(() => seen.at(-1)).toEqual({ marks: [90, 80], pending: true });
    // La copia no se adelanta a lo que el servidor confirmó.
    expect(copies.readHistory(uid, id)?.entries).toHaveLength(1);

    await enableNetwork(services.db);
    await synced;
    await expect.poll(() => seen.at(-1)).toEqual({ marks: [90, 80], pending: false });
    await expect.poll(() => copies.readHistory(uid, id)?.entries.length).toBe(2);
  });

  it('LEC-A9: sin señal muestra lo guardado, y al volver lo confirma con el servidor', async () => {
    const id = await newExercise(80);
    await visit(id, [80]);
    // El ejercicio queda en la caché del dispositivo, como si la lista estuviera abierta.
    keepAlive.push(
      phone.watchList(
        () => {},
        () => {},
      ),
    );
    await new Promise((r) => setTimeout(r, 300));
    await disableNetwork(services.db);
    const seen: (number | null)[][] = [];
    keepAlive.push(
      phone.watchDetail(
        id,
        (detail) => seen.push(marks(detail)),
        () => {},
      ),
    );
    await expect.poll(() => seen.at(-1)).toEqual([80]);

    // Otro celular cargó una marca: la lista guardada no lo sabe, el servidor sí.
    await patchSilently(`users/${uid}/exercises/${id}/entries/otra`, {
      rmKg: { integerValue: 95 },
      reps: { nullValue: null },
      date: { stringValue: '2026-03-01' },
      comment: { nullValue: null },
      createdAt: { timestampValue: new Date().toISOString() },
    });
    await patchSilently(`users/${uid}/exercises/${id}`, {
      updatedAt: { timestampValue: new Date().toISOString() },
    });
    await enableNetwork(services.db);
    await expect.poll(() => seen.at(-1)).toEqual([95, 80]);
  });
});

describe('series desde lo guardado (spec 018)', () => {
  const serie = (fields: Partial<SerieInput> = {}): SerieInput => ({
    reps: 5,
    kg: 60,
    date: '2026-01-12',
    ...fields,
  });
  const kgs = (detail: ExerciseDetail | null) =>
    (detail?.entries ?? []).map((e) => e.series.map((s) => s.kg));
  /** Abre el detalle hasta que muestre esas series y queden guardadas, y lo cierra. */
  async function visitSeries(id: string, expected: number[]) {
    const off = phone.watchDetail(
      id,
      () => {},
      () => {},
    );
    await expect
      .poll(() => copies.readHistory(uid, id)?.entries[0]?.series.map((s) => s.kg))
      .toEqual(expected);
    off();
  }
  const entryIdOf = (id: string) => copies.readHistory(uid, id)?.entries[0]?.id ?? '';

  it('SER-A13: reabrir un RM con series que no cambió no vuelve a leerlas', async () => {
    const id = await newExercise(80);
    await visit(id, [80]);
    const entryId = entryIdOf(id);
    await (await phone.addSerie(id, entryId, serie())).synced;
    await visitSeries(id, [60]);

    await changeSilently(id, entryId);
    const detail = await settled(id);
    expect(marks(detail)).toEqual([80]);
    expect(kgs(detail)).toEqual([[60]]);
  });

  it('SER-A13: una serie agregada o borrada en otro dispositivo se ve al abrirlo', async () => {
    const id = await newExercise(80);
    await visit(id, [80]);
    const entryId = entryIdOf(id);
    const other = device(createLocalSnapshot(createMemoryStorage()));

    const added = await other.addSerie(id, entryId, serie());
    await added.synced;
    await visitSeries(id, [60]);

    await (await other.removeSerie(id, entryId, { ...serie(), id: added.value })).synced;
    await visitSeries(id, []);
  });

  it('SER-A13: dos dispositivos que agregan a la vez no se pisan', async () => {
    const id = await newExercise(80);
    await visit(id, [80]);
    const entryId = entryIdOf(id);
    // Otro cliente de Firestore, con su propia caché, en la misma cuenta.
    const tablet = initializeApp({ projectId: DEMO_PROJECT_ID, apiKey: 'demo-api-key' }, 'tablet');
    const auth = getAuth(tablet);
    connectAuthEmulator(auth, EMULATORS.auth, { disableWarnings: true });
    const db = getFirestore(tablet);
    connectFirestoreEmulator(db, EMULATORS.firestore.host, EMULATORS.firestore.port);
    try {
      await signInWithEmailAndPassword(auth, email, 'secreto-123');
      const other = createExercisesRepository({ db }, uid);
      const writes = await Promise.all([
        phone.addSerie(id, entryId, serie({ kg: 60 })),
        other.addSerie(id, entryId, serie({ kg: 65 })),
      ]);
      await Promise.all(writes.map((w) => w.synced));
      expect(kgs(await settled(id)).map(sorted)).toEqual([[60, 65]]);
    } finally {
      await deleteApp(tablet);
    }
  });

  it('SER-A14: con el historial guardado por una versión anterior, se lee de nuevo', async () => {
    const id = await newExercise(80);
    await visit(id, [80]);
    await (await phone.addSerie(id, entryIdOf(id), serie())).synced;
    await visitSeries(id, [60]);
    // Lo que guardaba la versión anterior: la misma versión del ejercicio, sin el campo.
    const copy = copies.readHistory(uid, id);
    const entries = copy?.entries.map(({ series: _, ...entry }) => entry);
    copies.writeHistory(uid, id, { version: copy?.version, entries } as HistoryCopy);

    expect(kgs(await settled(id))).toEqual([[60]]);
    expect(copies.readHistory(uid, id)?.entries[0]?.series).toHaveLength(1);
  });
});

describe('ejercicios del catálogo desde lo guardado (spec 017)', () => {
  it('LEC-A7: el detalle toma nombre y modo del catálogo guardado', async () => {
    await putCatalogItem(backSq);
    await (await phone.addEntry('back-sq', { rmKg: 100, date: '2026-06-10' })).synced;
    await visit('back-sq', [100]);
    await expect.poll(() => copies.readCatalog()?.items.length).toBe(1);
    await patchSilently('catalog/back-sq', { name: { stringValue: 'Leído de nuevo' } });
    expect((await settled('back-sq'))?.name).toBe('Back SQ');

    await putCatalogItem({ ...backSq, name: 'Back Squat', gimnastico: true });
    expect(await settled('back-sq')).toMatchObject({ name: 'Back Squat', gimnastico: true });
  });

  it('sin marcas del atleta no hay historial, y borrar la última lo vacía', async () => {
    await putCatalogItem(backSq);
    expect(marks(await settled('back-sq'))).toEqual([]);
    const { value: entryId, synced } = await phone.addEntry('back-sq', {
      rmKg: 100,
      date: '2026-06-10',
    });
    await synced;
    await visit('back-sq', [100]);
    await (await phone.removeEntry('back-sq', entryId)).synced;
    const detail = await settled('back-sq');
    expect(detail).toMatchObject({ name: 'Back SQ', entries: [] });
    expect(copies.readHistory(uid, 'back-sq')).toBeNull();
  });
});
