import {
  collection,
  collectionGroup,
  type DocumentSnapshot,
  doc,
  type Firestore,
  getDocFromServer,
  getDocsFromServer,
} from 'firebase/firestore';
import { buildAthleteExercises, summarizeAthletes } from '../../domain/athletes';
import type { Current, ExerciseSource } from '../../domain/models';
import { createLocalSnapshot } from '../localSnapshot';
import type { AthletesRepository, Reading } from '../ports';
import { type CatalogSource, createCatalogSource } from './catalogSource';
import { mapFirestoreError } from './firestoreErrors';

// AthletesRepository sobre Firestore (DATA-14, DATA-15, spec 012). La lista no lee
// registros (MEJ-A13): perfiles, `collectionGroup` de ejercicios (con su `current`), el
// catálogo y la versión del código de acceso (ACC-A12, A13). Los registros se piden por atleta, solo de los ejercicios con marca.
// El uid de cada ejercicio sale de su ruta (`users/{uid}/exercises/{id}`).
// Lee siempre del servidor (`getDocsFromServer`): sin señal rechaza con NETWORK en lugar de
// mostrar una caché parcial como si fuera la base completa (DATA-16, ATL-A6). Cada pedido
// lee: que sea una vez por día lo decide `LocalSnapshot.wrapAthletes` (DATA-21, ATL-A7).
// Del catálogo se piden solo los cambios desde el que está guardado (DATA-22).

const readNow = <T>(data: T): Reading<T> => ({ data, readAt: Date.now() });

export type AthletesRepositoryDeps = { readonly db: Firestore };

const text = (d: DocumentSnapshot, field: string) => {
  const value = d.get(field);
  return typeof value === 'string' ? value : null;
};

const number = (d: DocumentSnapshot, field: string) => {
  const value = d.get(field);
  return typeof value === 'number' ? value : null;
};

function toExercise(d: DocumentSnapshot) {
  const gimnastico = d.get('gimnastico');
  return {
    id: d.id,
    source: (d.get('source') === 'catalog' ? 'catalog' : 'own') as ExerciseSource,
    name: text(d, 'name'),
    gimnastico: typeof gimnastico === 'boolean' ? gimnastico : null,
  };
}

function toCurrent(d: DocumentSnapshot): Current | null {
  const current = d.get('current');
  if (current == null || typeof current !== 'object') return null;
  const date = typeof current.date === 'string' ? current.date : null;
  if (!date) return null;
  const rmKg = typeof current.rmKg === 'number' ? current.rmKg : null;
  const reps = typeof current.reps === 'number' ? current.reps : null;
  return { rmKg, reps, date };
}

function toEntry(d: DocumentSnapshot, exerciseId: string) {
  const date = text(d, 'date');
  if (!date) return [];
  const createdAt = d.get('createdAt', { serverTimestamps: 'estimate' });
  return [
    {
      exerciseId,
      id: d.id,
      rmKg: number(d, 'rmKg'),
      reps: number(d, 'reps'),
      date,
      comment: text(d, 'comment'),
      createdAt: typeof createdAt?.toMillis === 'function' ? createdAt.toMillis() : 0,
    },
  ];
}

export function createAthletesRepository(
  services: AthletesRepositoryDeps,
  catalogSource: CatalogSource = createCatalogSource(services, createLocalSnapshot(null)),
): AthletesRepository {
  return {
    async list(adminUid) {
      const db = services.db;
      try {
        const [users, exercises, catalog, access] = await Promise.all([
          getDocsFromServer(collection(db, 'users')),
          getDocsFromServer(collectionGroup(db, 'exercises')),
          catalogSource.fetch(),
          getDocFromServer(doc(db, 'access', 'current')),
        ]);
        return readNow(
          summarizeAthletes({
            adminUid,
            accessVersion: number(access, 'version'),
            profiles: users.docs.map((d) => ({
              uid: d.id,
              alias: text(d, 'alias') ?? '',
              accessVersion: number(d, 'accessVersion'),
            })),
            exercises: exercises.docs.flatMap((d) => {
              const uid = d.ref.parent.parent?.id;
              if (!uid) return [];
              const { id, source, gimnastico } = toExercise(d);
              return [{ uid, id, source, gimnastico, current: toCurrent(d) }];
            }),
            catalog,
          }),
        );
      } catch (error) {
        throw mapFirestoreError(error);
      }
    },

    async load(uid) {
      const exercisesRef = collection(services.db, 'users', uid, 'exercises');
      try {
        const [exercises, catalog] = await Promise.all([
          getDocsFromServer(exercisesRef),
          catalogSource.fetch(),
        ]);
        // Sin `current` no hay registros: esos ejercicios no gastan una consulta.
        const marked = exercises.docs.filter((d) => toCurrent(d) != null);
        const entries = await Promise.all(
          marked.map(async (d) =>
            (await getDocsFromServer(collection(d.ref, 'entries'))).docs.flatMap((e) =>
              toEntry(e, d.id),
            ),
          ),
        );
        return readNow(
          buildAthleteExercises({
            exercises: exercises.docs.map(toExercise),
            entries: entries.flat(),
            catalog,
          }),
        );
      } catch (error) {
        throw mapFirestoreError(error);
      }
    },
  };
}
