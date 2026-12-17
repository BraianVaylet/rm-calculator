import {
  collection,
  collectionGroup,
  type DocumentSnapshot,
  type Firestore,
  getDocs,
} from 'firebase/firestore';
import { type AthleteSources, buildAthletes } from '../../domain/athletes';
import type { AthletesRepository } from '../ports';
import { mapFirestoreError } from './firestoreErrors';

// AthletesRepository sobre Firestore (DATA-14, spec 012). Cuatro consultas de una
// vez: perfiles, `collectionGroup` de ejercicios y de registros, y el catálogo. El
// uid y el ejercicio de cada documento salen de su ruta
// (`users/{uid}/exercises/{id}/entries/{entryId}`): no hace falta un campo nuevo.

export type AthletesRepositoryDeps = { readonly db: Firestore };

const text = (d: DocumentSnapshot, field: string) => {
  const value = d.get(field);
  return typeof value === 'string' ? value : null;
};

const number = (d: DocumentSnapshot, field: string) => {
  const value = d.get(field);
  return typeof value === 'number' ? value : null;
};

export function createAthletesRepository(services: AthletesRepositoryDeps): AthletesRepository {
  return {
    async load(adminUid) {
      const db = services.db;
      try {
        const [users, exercises, entries, catalog] = await Promise.all([
          getDocs(collection(db, 'users')),
          getDocs(collectionGroup(db, 'exercises')),
          getDocs(collectionGroup(db, 'entries')),
          getDocs(collection(db, 'catalog')),
        ]);
        const sources: AthleteSources = {
          adminUid,
          profiles: users.docs.map((d) => ({ uid: d.id, alias: text(d, 'alias') ?? '' })),
          exercises: exercises.docs.flatMap((d) => {
            const uid = d.ref.parent.parent?.id;
            if (!uid) return [];
            const gimnastico = d.get('gimnastico');
            return [
              {
                uid,
                id: d.id,
                source: d.get('source') === 'catalog' ? ('catalog' as const) : ('own' as const),
                name: text(d, 'name'),
                gimnastico: typeof gimnastico === 'boolean' ? gimnastico : null,
              },
            ];
          }),
          entries: entries.docs.flatMap((d) => {
            const exercise = d.ref.parent.parent;
            const uid = exercise?.parent.parent?.id;
            const date = text(d, 'date');
            if (!exercise || !uid || !date) return [];
            const createdAt = d.get('createdAt', { serverTimestamps: 'estimate' });
            return [
              {
                uid,
                exerciseId: exercise.id,
                id: d.id,
                rmKg: number(d, 'rmKg'),
                reps: number(d, 'reps'),
                date,
                comment: text(d, 'comment'),
                createdAt: typeof createdAt?.toMillis === 'function' ? createdAt.toMillis() : 0,
              },
            ];
          }),
          catalog: catalog.docs.map((d) => ({
            id: d.id,
            name: text(d, 'name') ?? '',
            gimnastico: d.get('gimnastico') === true,
            observacion: text(d, 'observacion'),
            deleted: d.get('deleted') === true,
          })),
        };
        return buildAthletes(sources);
      } catch (error) {
        throw mapFirestoreError(error);
      }
    },
  };
}
