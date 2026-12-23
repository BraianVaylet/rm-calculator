import {
  arrayRemove,
  arrayUnion,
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
import {
  prepareCreate,
  prepareEntry,
  prepareMeta,
  prepareName,
  prepareSerie,
} from '../../domain/commands';
import { canRemoveEntry, pickCurrent } from '../../domain/entries';
import { AppError } from '../../domain/errors';
import { mergeExercises } from '../../domain/exercises';
import type { CatalogLink, EntryData, Exercise, RmEntry } from '../../domain/models';
import type { RmWithSeries } from '../../domain/series';
import {
  type CatalogRecord,
  createLocalSnapshot,
  type HistoryCopy,
  type LocalCopies,
} from '../localSnapshot';
import type { ExerciseDetail, ExercisesRepository, Unsubscribe } from '../ports';
import { MAX_BATCH_OPS } from './accountRepository';
import { type CatalogSource, createCatalogSource } from './catalogSource';
import {
  type EntryDoc,
  type ExerciseDoc,
  type LinkDoc,
  toCatalogDetail,
  toDetail,
  toEntry,
} from './converters';
import { docVersion } from './docVersion';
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
//
// Las marcas se guardan en el dispositivo (DATA-23, plan 017, decisión 4): cada escritura de
// una marca actualiza el `updatedAt` de su ejercicio en el mismo lote, así que si coincide
// con el de la copia no hay nada nuevo que leer.

/** `db` se lee en cada operación: cambia tras el logout (ver FirebaseServices). */
export type ExercisesRepositoryDeps = { readonly db: Firestore };

export type ExercisesSources = { copies: LocalCopies; catalog: CatalogSource };

/** Sin copia en el dispositivo: lee completo en cada pedido. */
function withoutCopies(services: ExercisesRepositoryDeps): ExercisesSources {
  const copies = createLocalSnapshot(null);
  return { copies, catalog: createCatalogSource(services, copies) };
}

// Un serverTimestamp pendiente se lee como null; el reloj lo resuelve a ms.
const READ: SnapshotOptions = { serverTimestamps: 'none' };
const clock = createPendingClock();

type UserExerciseDoc = ExerciseDoc | LinkDoc;

const userData = (snap: DocumentSnapshot) => snap.data(READ) as UserExerciseDoc;
const entriesOf = (snap: QuerySnapshot): RmWithSeries[] =>
  snap.docs.map((d) => {
    const data = d.data(READ) as EntryDoc;
    return toEntry(d.id, data, clock.resolve(d.id, data.createdAt));
  });

/** De la caché o con escrituras sin sincronizar: puede no ser lo que hay en el servidor. */
const isUnconfirmed = ({ metadata }: DocumentSnapshot | QuerySnapshot) =>
  metadata.fromCache || metadata.hasPendingWrites;

/** Qué es un id para el atleta: un propio, o un ítem del catálogo con su vínculo si hay. */
type Target =
  | { kind: 'own'; exercise: ExerciseDoc }
  | { kind: 'catalog'; item: CatalogRecord; link: LinkDoc | undefined };

/**
 * Un documento por id con una consulta: sin señal responde desde la caché aunque no
 * exista (getDoc rechaza si el documento nunca estuvo en la caché).
 */
const lookup = (ref: CollectionReference, id: string): Promise<QueryDocumentSnapshot | undefined> =>
  getDocs(query(ref, where(documentId(), '==', id))).then((snap) => snap.docs[0]);

export function createExercisesRepository(
  services: ExercisesRepositoryDeps,
  uid: string,
  { copies, catalog }: ExercisesSources = withoutCopies(services),
): ExercisesRepository {
  const exercisesRef = () => collection(services.db, 'users', uid, 'exercises');
  const exerciseRef = (id: string) => doc(services.db, 'users', uid, 'exercises', id);
  const entriesRef = (id: string) => collection(exerciseRef(id), 'entries');

  const resolve = (id: string) =>
    mapped(async (): Promise<Target & { version: string | null }> => {
      const [mine, item] = await Promise.all([lookup(exercisesRef(), id), catalog.get(id)]);
      const data = mine && userData(mine);
      const version = mine ? docVersion(mine) : null;
      if (data?.source === 'own') return { kind: 'own', exercise: data, version };
      if (item) return { kind: 'catalog', item, link: data, version };
      throw new AppError('ERROR');
    });

  /** Lo que se edita solo en los propios (009 tech §5). */
  const requireOwn = async (id: string) => {
    if ((await resolve(id)).kind === 'catalog') throw new AppError('CATALOG_READ_ONLY');
  };

  /** Las marcas guardadas, solo si son las de esa versión del ejercicio. */
  const savedEntries = (id: string, version: string | null) => {
    const copy = version === null ? null : copies.readHistory(uid, id);
    return copy?.version === version ? copy?.entries : undefined;
  };

  /** Ejercicio y registros actuales: servidor si hay red, si no la caché. */
  const read = async (id: string) => {
    const target = await resolve(id);
    const entries =
      savedEntries(id, target.version) ?? entriesOf(await mapped(() => getDocs(entriesRef(id))));
    const gimnastico = target.kind === 'own' ? target.exercise.gimnastico : target.item.gimnastico;
    return { target, gimnastico, entries };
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

  /**
   * Lote: las series del RM y el `updatedAt` del ejercicio, que avisa a los otros dispositivos
   * que su copia quedó vieja (LEC-A9). `current` no cambia: no hace falta leer nada antes.
   */
  const commitSeries = (
    id: string,
    entryId: string,
    series: ReturnType<typeof arrayUnion | typeof arrayRemove>,
  ) => {
    const batch = writeBatch(services.db);
    batch.update(doc(entriesRef(id), entryId), { series });
    batch.update(exerciseRef(id), { updatedAt: serverTimestamp() });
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
      let items: CatalogRecord[] | undefined;
      let itemsPending = false;
      let mine: QuerySnapshot | undefined;
      const emit = () => {
        if (!items || !mine) return;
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
        const pending = itemsPending || mine.metadata.hasPendingWrites;
        onData(mergeExercises(items, own, links), { pending });
      };
      const offCatalog = catalog.watch((records, meta) => {
        items = records;
        itemsPending = meta.pending;
        emit();
      }, onError);
      const offMine = onSnapshot(
        exercisesRef(),
        // Con metadatos: la confirmación del servidor (pending → false) también emite.
        { includeMetadataChanges: true },
        (snap) => {
          mine = snap;
          emit();
        },
        (error) => onError(mapFirestoreError(error)),
      );
      return () => {
        offCatalog();
        offMine();
      };
    },

    watchDetail(id, onData, onError) {
      let exercise: DocumentSnapshot | undefined;
      let item: CatalogRecord | undefined;
      /** `undefined` hasta que llega el catálogo. */
      let itemPending: boolean | undefined;
      let entries: QuerySnapshot | undefined;
      let offEntries: Unsubscribe | undefined;
      let saving: ReturnType<typeof setTimeout> | undefined;
      const fail = (error: unknown) => onError(mapFirestoreError(error));
      const options = { includeMetadataChanges: true };

      /**
       * Las marcas de la copia mientras sean las de esta versión del ejercicio; si no, se
       * escuchan. Desde la caché, la versión puede ser vieja: la copia se muestra igual y la
       * respuesta del servidor, que llega por el mismo camino, la confirma o la descarta.
       */
      const currentEntries = (snap: DocumentSnapshot): RmWithSeries[] | undefined => {
        if (entries) return entriesOf(entries);
        // Uno del catálogo sin vínculo no tiene marcas.
        if (!snap.exists()) return [];
        const saved = savedEntries(id, docVersion(snap));
        if (saved) return saved;
        offEntries ??= onSnapshot(
          entriesRef(id),
          options,
          (next) => {
            entries = next;
            emit();
          },
          fail,
        );
        return undefined;
      };

      /** Guarda el historial, solo si el ejercicio y las marcas los confirmó el servidor. */
      const save = () => {
        if (!exercise || isUnconfirmed(exercise)) return;
        if (!exercise.exists()) {
          copies.writeHistory(uid, id, null);
          return;
        }
        const version = docVersion(exercise);
        if (!version || !entries || isUnconfirmed(entries)) return;
        copies.writeHistory(uid, id, {
          version,
          entries: entriesOf(entries),
        } satisfies HistoryCopy);
      };

      const emit = () => {
        if (!exercise || itemPending === undefined) return;
        const marks = currentEntries(exercise);
        if (!marks) return;
        // Un mismo cambio del servidor llega primero al ejercicio y después a las marcas, en
        // avisos separados: se guarda recién cuando llegaron los dos.
        clearTimeout(saving);
        saving = setTimeout(save);
        const pending =
          exercise.metadata.hasPendingWrites ||
          itemPending ||
          (entries?.metadata.hasPendingWrites ?? false);
        const mine = exercise.exists() ? userData(exercise) : undefined;
        let detail: ExerciseDetail | null = null;
        if (mine?.source === 'own') {
          detail = toDetail(id, mine, marks, clock.resolve(id, mine.createdAt));
        } else if (item && !(item.deleted && !mine)) {
          // Borrado por el profe: sigue solo si el atleta tiene marcas (CAT-A13, A14).
          const createdAt = mine
            ? clock.resolve(id, mine.createdAt)
            : (item.createdAt ?? clock.resolve(id, null));
          detail = toCatalogDetail(id, item, marks, createdAt);
        }
        onData(detail, { pending });
      };

      const offExercise = onSnapshot(
        exerciseRef(id),
        options,
        (snap) => {
          exercise = snap;
          emit();
        },
        fail,
      );
      const offCatalog = catalog.watch((records, meta) => {
        item = records.find((record) => record.id === id);
        // Solo si el detalle depende del catálogo: lo pendiente en otro ítem no es de acá.
        itemPending = meta.pending && item !== undefined;
        emit();
      }, onError);
      return () => {
        clearTimeout(saving);
        offExercise();
        offCatalog();
        offEntries?.();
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

    async addSerie(id, entryId, input) {
      // El id sale del SDK (20 letras o números) aunque no nombre un documento. Sin él,
      // arrayUnion descartaría una serie igual a otra del mismo día.
      const serie = { id: doc(entriesRef(id)).id, ...prepareSerie(input) };
      return written(serie.id, [commitSeries(id, entryId, arrayUnion(serie))]);
    },

    async removeSerie(id, entryId, { id: serieId, reps, kg, date }) {
      // arrayRemove compara el valor completo: van los cuatro campos y nada más.
      const serie = { id: serieId, reps, kg, date };
      return written(undefined, [commitSeries(id, entryId, arrayRemove(serie))]);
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
