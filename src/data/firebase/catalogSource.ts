import {
  collection,
  documentId,
  type Firestore,
  getDocs,
  getDocsFromCache,
  getDocsFromServer,
  onSnapshot,
  type QueryDocumentSnapshot,
  type QuerySnapshot,
  query,
  where,
} from 'firebase/firestore';
import { AppError } from '../../domain/errors';
import { FULL_CATALOG_READ_DAYS } from '../../domain/limits';
import type { CatalogCopy, CatalogRecord, LocalCopies } from '../localSnapshot';
import type { ErrorCallback, SnapshotMeta, Unsubscribe } from '../ports';
import { errorCodeOf } from './authErrors';
import type { CatalogDoc } from './converters';
import { docVersion, newestVersion, versionTimestamp } from './docVersion';
import { mapFirestoreError } from './firestoreErrors';

// El catálogo del profe para los tres repositorios que lo leen (DATA-22, plan 017,
// decisión 3). Queda guardado en el dispositivo y al servidor se le pide solo lo que cambió
// desde entonces: sin cambios, una lectura en lugar de una por ítem. Alcanza porque el
// borrado es lógico y también actualiza `updatedAt`.

//
// Con un código de acceso publicado, el servidor niega el catálogo a quien no lo cargó
// (spec 016). Lo que ya estaba guardado se sigue mostrando: el acceso se pide al abrir la
// app, no a quien la está usando.

export type CatalogSource = {
  /** Todos los ítems, también los borrados, sin un orden definido. */
  watch(
    onData: (records: CatalogRecord[], meta: SnapshotMeta) => void,
    onError: ErrorCallback,
  ): Unsubscribe;
  /** Un ítem de lo guardado, con lo pendiente incluido; si no está, se consulta. */
  get(id: string): Promise<CatalogRecord | undefined>;
  /** Todo, confirmado por el servidor: sin señal rechaza en lugar de servir lo guardado. */
  fetch(): Promise<CatalogRecord[]>;
};

/** `db` se lee en cada operación: cambia tras el logout (ver FirebaseServices). */
type CatalogSourceDeps = { readonly db: Firestore };

const isDenied = (error: unknown) => errorCodeOf(error) === 'permission-denied';

const FULL_READ_MS = FULL_CATALOG_READ_DAYS * 24 * 60 * 60 * 1000;

function toRecord(d: QueryDocumentSnapshot): CatalogRecord {
  const { name, gimnastico, observacion, deleted, createdAt } = d.data({
    serverTimestamps: 'none',
  }) as CatalogDoc;
  return {
    id: d.id,
    name,
    gimnastico,
    observacion,
    deleted,
    createdAt: createdAt?.toMillis() ?? null,
  };
}

/** Los de `docs` pisan a los de `base`. */
function overlay(
  base: readonly CatalogRecord[],
  ...docs: (readonly QueryDocumentSnapshot[])[]
): CatalogRecord[] {
  const byId = new Map(base.map((record) => [record.id, record]));
  for (const d of docs.flat()) byId.set(d.id, toRecord(d));
  return [...byId.values()];
}

export function createCatalogSource(
  services: CatalogSourceDeps,
  copies: LocalCopies,
  now: () => number = Date.now,
): CatalogSource {
  const catalogRef = () => collection(services.db, 'catalog');

  /** La copia, salvo que toque leer completo: así ninguna queda mal para siempre. */
  function usableCopy(): CatalogCopy | null {
    const copy = copies.readCatalog();
    // Un reloj atrasado deja `fullAt` en el futuro: también se lee completo.
    const age = copy ? now() - copy.fullAt : 0;
    return copy && age >= 0 && age < FULL_READ_MS ? copy : null;
  }

  // `>` y no `>=`: la precarga escribe 11 ítems con la misma hora y volverían siempre. Los
  // de un mismo lote llegan juntos, así que no queda ninguno afuera.
  const changesSince = (copy: CatalogCopy | null) =>
    copy
      ? query(catalogRef(), where('updatedAt', '>', versionTimestamp(copy.version)))
      : catalogRef();

  /** Guarda lo que confirmó el servidor. Desde la caché, `snap` puede estar incompleto. */
  function save(copy: CatalogCopy | null, snap: QuerySnapshot) {
    if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
    if (copy && snap.empty) return;
    const version = newestVersion([copy?.version ?? null, ...snap.docs.map(docVersion)]);
    if (!version) return;
    copies.writeCatalog({
      items: overlay(copy?.items ?? [], snap.docs),
      version,
      fullAt: copy?.fullAt ?? now(),
    });
  }

  return {
    watch(onData, onError) {
      // Fija mientras dure la escucha: lo que llega es todo lo que cambió desde esta copia.
      const copy = usableCopy();
      /** Lo que se muestra debajo de los cambios. */
      let base = copy;
      let changes: QuerySnapshot | undefined;
      let local: QuerySnapshot | undefined;
      const update = () => {
        // Sin copia hay que esperar la lectura completa: la caché sola puede ser parcial.
        if (!local || !(base || changes)) return;
        const pending =
          local.metadata.hasPendingWrites || (changes?.metadata.hasPendingWrites ?? false);
        // Con algo pendiente, un ítem puede faltar en `changes` hasta que se confirme.
        if (changes && !pending) save(copy, changes);
        onData(overlay(base?.items ?? [], changes?.docs ?? [], local.docs), { pending });
      };
      const denied = () => {
        // Vale la copia aunque toque leer completo.
        base = copy ?? copies.readCatalog();
        if (base || changes) update();
        else onError(new AppError('ACCESS_REQUIRED'));
      };
      const fail = (error: unknown) => onError(mapFirestoreError(error));
      // Con metadatos: la confirmación del servidor (pending → false) también emite.
      const offs = [
        onSnapshot(
          changesSince(copy),
          { includeMetadataChanges: true },
          (snap) => {
            changes = snap;
            update();
          },
          (error) => (isDenied(error) ? denied() : fail(error)),
        ),
        // Solo la caché, sin lecturas: de acá salen los cambios sin sincronizar. La consulta
        // de arriba no los trae, porque su `updatedAt` todavía no existe (LEC-A8).
        onSnapshot(
          catalogRef(),
          { includeMetadataChanges: true, source: 'cache' },
          (snap) => {
            local = snap;
            update();
          },
          fail,
        ),
      ];
      return () => {
        for (const off of offs) off();
      };
    },

    async get(id) {
      const byId = query(catalogRef(), where(documentId(), '==', id));
      const cached = (await getDocsFromCache(byId)).docs[0];
      if (cached) return toRecord(cached);
      const saved = usableCopy()?.items.find((record) => record.id === id);
      if (saved) return saved;
      try {
        const found = (await getDocs(byId)).docs[0];
        return found && toRecord(found);
      } catch (error) {
        if (!isDenied(error)) throw error;
        const old = copies.readCatalog()?.items.find((record) => record.id === id);
        if (old) return old;
        throw new AppError('ACCESS_REQUIRED');
      }
    },

    async fetch() {
      try {
        const copy = usableCopy();
        const changes = await getDocsFromServer(changesSince(copy));
        save(copy, changes);
        return overlay(copy?.items ?? [], changes.docs);
      } catch (error) {
        throw mapFirestoreError(error);
      }
    },
  };
}
