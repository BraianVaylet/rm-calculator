import {
  collection,
  type DocumentReference,
  type DocumentSnapshot,
  doc,
  type Firestore,
  getDoc,
  getDocs,
  onSnapshot,
  type QuerySnapshot,
  type SnapshotOptions,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { prepareCreate, prepareEntry, prepareMeta, prepareName } from '../../domain/commands';
import { canRemoveEntry, pickCurrent } from '../../domain/entries';
import { AppError } from '../../domain/errors';
import { sortByName } from '../../domain/exercises';
import type { EntryData, RmEntry } from '../../domain/models';
import type { ExerciseDetail, ExercisesRepository, WriteResult } from '../ports';
import { MAX_BATCH_OPS } from './accountRepository';
import {
  type EntryDoc,
  type ExerciseDoc,
  toDetail,
  toEntry,
  toExerciseListItem,
} from './converters';
import { mapFirestoreError } from './firestoreErrors';
import { createPendingClock } from './pendingClock';

// ExercisesRepository sobre Firestore (DATA-6; 003 tech §4, 004 tech §2,
// 006 tech §2). Offline-first:
// - ninguna escritura espera al servidor: `value` sale apenas el lote queda
//   aplicado en la caché local; `synced` es la confirmación;
// - sin transacciones: las lecturas previas (modo, registros) usan getDoc/getDocs,
//   que sin red responden desde la caché;
// - ids generados en el cliente con doc().

/** `db` se lee en cada operación: cambia tras el logout (ver FirebaseServices). */
export type ExercisesRepositoryDeps = { readonly db: Firestore };

// Un serverTimestamp pendiente se lee como null; el reloj lo resuelve a ms.
const READ: SnapshotOptions = { serverTimestamps: 'none' };
const clock = createPendingClock();

const exerciseData = (snap: DocumentSnapshot) => snap.data(READ) as ExerciseDoc;
const entriesOf = (snap: QuerySnapshot): RmEntry[] =>
  snap.docs.map((d) => {
    const data = d.data(READ) as EntryDoc;
    return toEntry(d.id, data, clock.resolve(d.id, data.createdAt));
  });

/** La escritura ya está aplicada localmente; `synced` rechaza con SYNC_FAILED. */
function written<T>(value: T, commits: Promise<void>[]): WriteResult<T> {
  const synced = Promise.all(commits).then(
    () => undefined,
    () => {
      throw new AppError('SYNC_FAILED');
    },
  );
  // Sin esto, un rechazo que nadie escucha todavía sería "unhandled"; quien
  // espere `synced` lo recibe igual (DATA-7 los registra a todos).
  synced.catch(() => {});
  return { value, synced };
}

async function mapped<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    throw mapFirestoreError(error);
  }
}

export function createExercisesRepository(
  services: ExercisesRepositoryDeps,
  uid: string,
): ExercisesRepository {
  const exercisesRef = () => collection(services.db, 'users', uid, 'exercises');
  const exerciseRef = (id: string) => doc(services.db, 'users', uid, 'exercises', id);
  const entriesRef = (id: string) => collection(exerciseRef(id), 'entries');

  /** Ejercicio y registros actuales: servidor si hay red, si no la caché. */
  const read = (id: string) =>
    mapped(async () => {
      const [exercise, entries] = await Promise.all([
        getDoc(exerciseRef(id)),
        getDocs(entriesRef(id)),
      ]);
      if (!exercise.exists()) throw new AppError('ERROR');
      return { exercise: exerciseData(exercise), entries: entriesOf(entries) };
    });

  /** Lote: el registro y el `current` recalculado del ejercicio, juntos. */
  const commitWithCurrent = (
    id: string,
    entries: readonly RmEntry[],
    write: (batch: ReturnType<typeof writeBatch>) => void,
  ) => {
    const batch = writeBatch(services.db);
    write(batch);
    batch.update(exerciseRef(id), { current: pickCurrent(entries), updatedAt: serverTimestamp() });
    return batch.commit();
  };

  const entryFields = (data: EntryData) => ({
    rmKg: data.rmKg,
    reps: data.reps,
    date: data.date,
    comment: data.comment,
  });

  return {
    watchList(onData, onError) {
      return onSnapshot(
        exercisesRef(),
        // Con metadatos: la confirmación del servidor (pending → false) también emite.
        { includeMetadataChanges: true },
        (snap) => {
          const items = snap.docs.map((d) => toExerciseListItem(d.id, exerciseData(d)));
          onData(sortByName(items), { pending: snap.metadata.hasPendingWrites });
        },
        (error) => onError(mapFirestoreError(error)),
      );
    },

    watchDetail(id, onData, onError) {
      let exercise: DocumentSnapshot | undefined;
      let entries: QuerySnapshot | undefined;
      const emit = () => {
        if (!exercise || !entries) return;
        const pending = exercise.metadata.hasPendingWrites || entries.metadata.hasPendingWrites;
        let detail: ExerciseDetail | null = null;
        if (exercise.exists()) {
          const data = exerciseData(exercise);
          detail = toDetail(id, data, entriesOf(entries), clock.resolve(id, data.createdAt));
        }
        onData(detail, { pending });
      };
      const fail = (error: unknown) => onError(mapFirestoreError(error));
      const options = { includeMetadataChanges: true };
      const offExercise = onSnapshot(
        exerciseRef(id),
        options,
        (snap) => {
          exercise = snap;
          emit();
        },
        fail,
      );
      const offEntries = onSnapshot(
        entriesRef(id),
        options,
        (snap) => {
          entries = snap;
          emit();
        },
        fail,
      );
      return () => {
        offExercise();
        offEntries();
      };
    },

    async create(input) {
      const { exercise, entry } = prepareCreate(input);
      const ref = doc(exercisesRef());
      const entryRef = doc(entriesRef(ref.id));
      const now = Date.now();
      clock.remember(ref.id, now);
      clock.remember(entryRef.id, now);
      const batch = writeBatch(services.db);
      batch.set(ref, {
        // R4': todo lo que crea el atleta es propio (los vínculos llegan en DATA-10).
        source: 'own',
        ...exercise,
        current: { rmKg: entry.rmKg, reps: entry.reps, date: entry.date },
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(entryRef, { ...entryFields(entry), createdAt: serverTimestamp() });
      return written(ref.id, [batch.commit()]);
    },

    async rename(id, name) {
      const update = { name: prepareName(name), updatedAt: serverTimestamp() };
      const batch = writeBatch(services.db);
      batch.update(exerciseRef(id), update);
      return written(undefined, [batch.commit()]);
    },

    async updateMeta(id, meta) {
      // EJE-A16: cambiar el modo no reescribe registros ni `current`.
      const batch = writeBatch(services.db);
      batch.update(exerciseRef(id), { ...prepareMeta(meta), updatedAt: serverTimestamp() });
      return written(undefined, [batch.commit()]);
    },

    async remove(id) {
      const snap = await mapped(() => getDocs(entriesRef(id)));
      // Registros primero; el ejercicio va en el último lote. Con menos de 500
      // registros es un solo lote atómico; si se corta, el ejercicio sigue visible.
      const refs: DocumentReference[] = [...snap.docs.map((d) => d.ref), exerciseRef(id)];
      const commits: Promise<void>[] = [];
      for (let i = 0; i < refs.length; i += MAX_BATCH_OPS) {
        const batch = writeBatch(services.db);
        for (const ref of refs.slice(i, i + MAX_BATCH_OPS)) batch.delete(ref);
        commits.push(batch.commit());
      }
      return written(undefined, commits);
    },

    async addEntry(id, input) {
      const { exercise, entries } = await read(id);
      const data = prepareEntry(exercise.gimnastico, input);
      const ref = doc(entriesRef(id));
      // El nuevo es el último cargado aunque el reloj local vaya atrás del servidor.
      const createdAt = Math.max(Date.now(), ...entries.map((e) => e.createdAt + 1));
      clock.remember(ref.id, createdAt);
      const all = [...entries, { ...data, id: ref.id, createdAt }];
      const commit = commitWithCurrent(id, all, (batch) =>
        batch.set(ref, { ...entryFields(data), createdAt: serverTimestamp() }),
      );
      return written(ref.id, [commit]);
    },

    async updateEntry(id, entryId, input) {
      const { exercise, entries } = await read(id);
      const previous = entries.find((e) => e.id === entryId);
      if (!previous) throw new AppError('ERROR');
      const data = prepareEntry(exercise.gimnastico, input);
      // createdAt no se toca: las reglas lo exigen inmutable y desempata el vigente.
      const all = entries.map((e) => (e.id === entryId ? { ...e, ...data } : e));
      const commit = commitWithCurrent(id, all, (batch) =>
        batch.update(doc(entriesRef(id), entryId), entryFields(data)),
      );
      return written(undefined, [commit]);
    },

    async removeEntry(id, entryId) {
      const { entries } = await read(id);
      if (!entries.some((e) => e.id === entryId)) throw new AppError('ERROR');
      if (!canRemoveEntry(entries.length)) throw new AppError('LAST_ENTRY');
      const rest = entries.filter((e) => e.id !== entryId);
      const commit = commitWithCurrent(id, rest, (batch) =>
        batch.delete(doc(entriesRef(id), entryId)),
      );
      return written(undefined, [commit]);
    },
  };
}
