import {
  collection,
  doc,
  type Firestore,
  getDoc,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { prepareCatalogInput, prepareCatalogUpdate } from '../../domain/commands';
import { DEFAULT_EXERCISES, slugify, sortByName } from '../../domain/exercises';
import { createLocalSnapshot } from '../localSnapshot';
import type { CatalogRepository } from '../ports';
import { type CatalogSource, createCatalogSource } from './catalogSource';
import { mapped, written } from './writes';

// CatalogRepository sobre Firestore (DATA-9; 009 tech §2, §3, §6). Lo lee toda
// cuenta con sesión y lo escribe solo el admin: lo garantiza R7, no este código.
// Las escrituras son sin lectura y funcionan sin señal; la precarga es la única
// transacción, y corre tras el login del admin.

/** `db` se lee en cada operación: cambia tras el logout (ver FirebaseServices). */
export type CatalogRepositoryDeps = { readonly db: Firestore };

export function createCatalogRepository(
  services: CatalogRepositoryDeps,
  // Sin copia en el dispositivo: lee completo en cada pedido.
  source: CatalogSource = createCatalogSource(services, createLocalSnapshot(null)),
): CatalogRepository {
  const catalogRef = () => collection(services.db, 'catalog');
  const itemRef = (id: string) => doc(services.db, 'catalog', id);

  return {
    watch(onData, onError) {
      return source.watch((records, meta) => {
        onData(sortByName(records.map(({ createdAt: _createdAt, ...item }) => item)), meta);
      }, onError);
    },

    async create(input) {
      const data = prepareCatalogInput(input);
      const ref = doc(catalogRef());
      const commit = setDoc(ref, {
        ...data,
        deleted: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return written(ref.id, [commit]);
    },

    async update(id, input) {
      const data = prepareCatalogUpdate(input);
      return written(undefined, [
        updateDoc(itemRef(id), { ...data, updatedAt: serverTimestamp() }),
      ]);
    },

    async remove(id) {
      return written(undefined, [
        updateDoc(itemRef(id), { deleted: true, updatedAt: serverTimestamp() }),
      ]);
    },

    ensureSeeded() {
      // Ids deterministas: el primero hace de marcador sin un documento extra (009 tech §3).
      const marker = itemRef(slugify(DEFAULT_EXERCISES[0]));
      return mapped(async () => {
        try {
          return await seed();
        } catch (error) {
          // Dos precargas a la vez: la que pierde escribe sobre documentos que ya existen,
          // R7 lo evalúa como update y lo niega (permission-denied, no aborted), así que
          // la transacción no reintenta. Si el marcador ya está, la otra ganó.
          if ((await getDoc(marker)).exists()) return 'existing' as const;
          throw error;
        }
      });

      function seed() {
        return runTransaction(services.db, async (tx) => {
          if ((await tx.get(marker)).exists()) return 'existing' as const;
          for (const name of DEFAULT_EXERCISES) {
            tx.set(itemRef(slugify(name)), {
              name,
              gimnastico: false,
              observacion: null,
              deleted: false,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          return 'created' as const;
        });
      }
    },
  };
}
