import {
  type CollectionReference,
  collection,
  type DocumentReference,
  type DocumentSnapshot,
  doc,
  documentId,
  type Firestore,
  getDocs,
  onSnapshot,
  type QueryDocumentSnapshot,
  type QuerySnapshot,
  query,
  type SnapshotOptions,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { prepareCreate, prepareEntry, prepareMeta, prepareName } from '../../domain/commands';
import { canRemoveEntry, pickCurrent } from '../../domain/entries';
import { AppError } from '../../domain/errors';
import { mergeExercises } from '../../domain/exercises';
import type { CatalogLink, EntryData, Exercise, RmEntry } from '../../domain/models';
import type { ExerciseDetail, ExercisesRepository } from '../ports';
import { MAX_BATCH_OPS } from './accountRepository';
import {
  type CatalogDoc,
  type EntryDoc,
  type ExerciseDoc,
  type LinkDoc,
  toCatalogDetail,
  toDetail,
  toEntry,
} from './converters';
import { mapFirestoreError } from './firestoreErrors';
import { createPendingClock } from './pendingClock';
import { mapped, written } from './writes';

// ExercisesRepository sobre Firestore (DATA-6; 003 tech §4, 004 tech §2,
// 006 tech §2). Offline-first:
// - ninguna escritura espera al servidor: `value` sale apenas el lote queda
//   aplicado en la caché local; `synced` es la confirmación;
// - sin transacciones: las lecturas previas (modo, registros) son consultas, que
//   sin red responden desde la caché, también cuando el documento no existe;
// - ids generados en el cliente con doc().
//
// Desde DATA-10 (009 tech §3) la lista suma el catálogo del profe. Un id del atleta
// es un propio (`source: 'own'`) o un ítem del catálogo, con o sin vínculo
// (`source: 'catalog'`, mismo id) según tenga marcas.

/** `db` se lee en cada operación: cambia tras el logout (ver FirebaseServices). */
export type ExercisesRepositoryDeps = { readonly db: Firestore };

// Un serverTimestamp pendiente se lee como null; el reloj lo resuelve a ms.
const READ: SnapshotOptions = { serverTimestamps: 'none' };
const clock = createPendingClock();

type UserExerciseDoc = ExerciseDoc | LinkDoc;

const userData = (snap: DocumentSnapshot) => snap.data(READ) as UserExerciseDoc;
const catalogData = (snap: DocumentSnapshot) => snap.data(READ) as CatalogDoc;
const entriesOf = (snap: QuerySnapshot): RmEntry[] =>
  snap.docs.map((d) => {
    const data = d.data(READ) as EntryDoc;
    return toEntry(d.id, data, clock.resolve(d.id, data.createdAt));
  });

/** Qué es un id para el atleta: un propio, o un ítem del catálogo con su vínculo si hay. */
type Target =
  | { kind: 'own'; exercise: ExerciseDoc }
  | { kind: 'catalog'; item: CatalogDoc; link: LinkDoc | undefined };

/**
 * Un documento por id con una consulta: sin señal responde desde la caché aunque no
 * exista (getDoc rechaza si el documento nunca estuvo en la caché).
 */
const lookup = (ref: CollectionReference, id: string): Promise<QueryDocumentSnapshot | undefined> =>
  getDocs(query(ref, where(documentId(), '==', id))).then((snap) => snap.docs[0]);

export function createExercisesRepository(
  services: ExercisesRepositoryDeps,
  uid: string,
): ExercisesRepository {
  const exercisesRef = () => collection(services.db, 'users', uid, 'exercises');
  const exerciseRef = (id: string) => doc(services.db, 'users', uid, 'exercises', id);
  const entriesRef = (id: string) => collection(exerciseRef(id), 'entries');
  const catalogRef = () => collection(services.db, 'catalog');

  const resolve = (id: string) =>
    mapped(async (): Promise<Target> => {
      const [mine, item] = await Promise.all([
        lookup(exercisesRef(), id),
        lookup(catalogRef(), id),
      ]);
      const data = mine && userData(mine);
      if (data?.source === 'own') return { kind: 'own', exercise: data };
      if (item) return { kind: 'catalog', item: catalogData(item), link: data };
      throw new AppError('ERROR');
    });

  /** Lo que se edita solo en los propios (009 tech §5). */
  const requireOwn = async (id: string) => {
    if ((await resolve(id)).kind === 'catalog') throw new AppError('CATALOG_READ_ONLY');
  };

  /** Ejercicio y registros actuales: servidor si hay red, si no la caché. */
  const read = async (id: string) => {
    const [target, entries] = await Promise.all([
      resolve(id),
      mapped(() => getDocs(entriesRef(id))),
    ]);
    const gimnastico = target.kind === 'own' ? target.exercise.gimnastico : target.item.gimnastico;
    return { target, gimnastico, entries: entriesOf(entries) };
  };

  /** Lote: el registro y el `current` recalculado del ejercicio (o vínculo), juntos. */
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
      let catalog: QuerySnapshot | undefined;
      let mine: QuerySnapshot | undefined;
      const emit = () => {
        if (!catalog || !mine) return;
        const own: Exercise[] = [];
        const links: CatalogLink[] = [];
        for (const d of mine.docs) {
          const data = userData(d);
          if (data.source === 'catalog') links.push({ id: d.id, current: data.current });
          else {
            const { name, gimnastico, observacion, dolor, current } = data;
            own.push({ id: d.id, name, gimnastico, observacion, dolor, current });
          }
        }
        const items = catalog.docs.map((d) => {
          const { name, gimnastico, observacion, deleted, createdAt } = catalogData(d);
          return {
            id: d.id,
            name,
            gimnastico,
            observacion,
            deleted,
            createdAt: createdAt?.toMillis() ?? null,
          };
        });
        const pending = catalog.metadata.hasPendingWrites || mine.metadata.hasPendingWrites;
        onData(mergeExercises(items, own, links), { pending });
      };
      const fail = (error: unknown) => onError(mapFirestoreError(error));
      // Con metadatos: la confirmación del servidor (pending → false) también emite.
      const options = { includeMetadataChanges: true };
      const offCatalog = onSnapshot(
        catalogRef(),
        options,
        (snap) => {
          catalog = snap;
          emit();
        },
        fail,
      );
      const offMine = onSnapshot(
        exercisesRef(),
        options,
        (snap) => {
          mine = snap;
          emit();
        },
        fail,
      );
      return () => {
        offCatalog();
        offMine();
      };
    },

    watchDetail(id, onData, onError) {
      let exercise: DocumentSnapshot | undefined;
      let item: DocumentSnapshot | undefined;
      let entries: QuerySnapshot | undefined;
      const emit = () => {
        if (!exercise || !item || !entries) return;
        const pending =
          exercise.metadata.hasPendingWrites ||
          item.metadata.hasPendingWrites ||
          entries.metadata.hasPendingWrites;
        const mine = exercise.exists() ? userData(exercise) : undefined;
        const catalog = item.exists() ? catalogData(item) : undefined;
        let detail: ExerciseDetail | null = null;
        if (mine?.source === 'own') {
          detail = toDetail(id, mine, entriesOf(entries), clock.resolve(id, mine.createdAt));
        } else if (catalog && !(catalog.deleted && !mine)) {
          // Borrado por el profe: sigue solo si el atleta tiene marcas (CAT-A13, A14).
          const createdAt = clock.resolve(id, mine?.createdAt ?? catalog.createdAt);
          detail = toCatalogDetail(id, catalog, entriesOf(entries), createdAt);
        }
        onData(detail, { pending });
      };
      const fail = (error: unknown) => onError(mapFirestoreError(error));
      const options = { includeMetadataChanges: true };
      const offs = [
        onSnapshot(
          exerciseRef(id),
          options,
          (snap) => {
            exercise = snap;
            emit();
          },
          fail,
        ),
        onSnapshot(
          doc(catalogRef(), id),
          options,
          (snap) => {
            item = snap;
            emit();
          },
          fail,
        ),
        onSnapshot(
          entriesRef(id),
          options,
          (snap) => {
            entries = snap;
            emit();
          },
          fail,
        ),
      ];
      return () => {
        for (const off of offs) off();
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
        // R4': lo que crea el atleta es propio; los vínculos los crea addEntry.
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
      await requireOwn(id);
      const update = { name: prepareName(name), updatedAt: serverTimestamp() };
      const batch = writeBatch(services.db);
      batch.update(exerciseRef(id), update);
      return written(undefined, [batch.commit()]);
    },

    async updateMeta(id, meta) {
      await requireOwn(id);
      // EJE-A16: cambiar el modo no reescribe registros ni `current`.
      const batch = writeBatch(services.db);
      batch.update(exerciseRef(id), { ...prepareMeta(meta), updatedAt: serverTimestamp() });
      return written(undefined, [batch.commit()]);
    },

    async remove(id) {
      // En uno del catálogo, exerciseRef es el vínculo: se van las marcas, el ítem
      // del profe queda (CAT-A16). Borrar un vínculo que no existe no falla.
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
      const { target, gimnastico, entries } = await read(id);
      const data = prepareEntry(gimnastico, input);
      const ref = doc(entriesRef(id));
      // El nuevo es el último cargado aunque el reloj local vaya atrás del servidor.
      const createdAt = Math.max(Date.now(), ...entries.map((e) => e.createdAt + 1));
      clock.remember(ref.id, createdAt);
      const all = [...entries, { ...data, id: ref.id, createdAt }];
      const batch = writeBatch(services.db);
      batch.set(ref, { ...entryFields(data), createdAt: serverTimestamp() });
      if (target.kind === 'catalog' && !target.link) {
        // Primer registro en uno del catálogo: el vínculo nace en el mismo lote (CAT-A9).
        clock.remember(id, createdAt);
        batch.set(exerciseRef(id), {
          source: 'catalog',
          current: pickCurrent(all),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.update(exerciseRef(id), { current: pickCurrent(all), updatedAt: serverTimestamp() });
      }
      return written(ref.id, [batch.commit()]);
    },

    async updateEntry(id, entryId, input) {
      const { gimnastico, entries } = await read(id);
      const previous = entries.find((e) => e.id === entryId);
      if (!previous) throw new AppError('ERROR');
      const data = prepareEntry(gimnastico, input);
      // createdAt no se toca: las reglas lo exigen inmutable y desempata el vigente.
      const all = entries.map((e) => (e.id === entryId ? { ...e, ...data } : e));
      const commit = commitWithCurrent(id, all, (batch) =>
        batch.update(doc(entriesRef(id), entryId), entryFields(data)),
      );
      return written(undefined, [commit]);
    },

    async removeEntry(id, entryId) {
      const { target, entries } = await read(id);
      if (!entries.some((e) => e.id === entryId)) throw new AppError('ERROR');
      const rest = entries.filter((e) => e.id !== entryId);
      if (target.kind === 'catalog' && rest.length === 0) {
        // En uno del catálogo el último se borra, y con él el vínculo (CAT-A10).
        const batch = writeBatch(services.db);
        batch.delete(doc(entriesRef(id), entryId));
        batch.delete(exerciseRef(id));
        return written(undefined, [batch.commit()]);
      }
      // REG-A14 vale solo para los propios.
      if (target.kind === 'own' && !canRemoveEntry(entries.length)) {
        throw new AppError('LAST_ENTRY');
      }
      const commit = commitWithCurrent(id, rest, (batch) =>
        batch.delete(doc(entriesRef(id), entryId)),
      );
      return written(undefined, [commit]);
    },

    async keepOrphan(id) {
      const target = await resolve(id);
      if (target.kind !== 'catalog' || !target.link || !target.item.deleted) {
        throw new AppError('ERROR');
      }
      const { name, gimnastico, observacion } = target.item;
      // Vínculo → propio (R4'): createdAt y current quedan; se suman los campos del propio.
      const batch = writeBatch(services.db);
      batch.update(exerciseRef(id), {
        source: 'own',
        name,
        gimnastico,
        observacion,
        dolor: false,
        updatedAt: serverTimestamp(),
      });
      return written(undefined, [batch.commit()]);
    },
  };
}
