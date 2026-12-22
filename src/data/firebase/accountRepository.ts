import {
  collection,
  type DocumentReference,
  doc,
  type Firestore,
  getDoc,
  getDocFromCache,
  getDocs,
  runTransaction,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import * as z from 'zod/mini';
import { fromZodError } from '../../domain/errors';
import { aliasSchema } from '../../domain/schemas';
import type { AccountRepository } from '../ports';
import type { TimestampLike } from './converters';
import { mapped, written } from './writes';

// AccountRepository sobre Firestore (DATA-5): precarga idempotente del perfil
// (003 tech §3; desde DATA-11, 009 tech §3: sin ejercicios, los base están en el
// catálogo) y borrado en cascada de la cuenta (002 tech §2).

/** Máximo de operaciones por lote de Firestore. */
export const MAX_BATCH_OPS = 500;

/** `db` se lee en cada operación: cambia tras el logout (ver FirebaseServices). */
export type AccountRepositoryDeps = { readonly db: Firestore };

// v2 (DATA-8): ejercicios con `source` y catálogo del profe (009 tech, R3').
const SCHEMA_VERSION = 2;

// Objeto y no el esquema suelto: así el error de campo sale como `alias`.
const aliasInputSchema = z.object({ alias: aliasSchema });

function parseAlias(alias: string): string {
  const parsed = aliasInputSchema.safeParse({ alias });
  if (!parsed.success) throw fromZodError(parsed.error);
  return parsed.data.alias;
}

export function createAccountRepository(services: AccountRepositoryDeps): AccountRepository {
  const userRef = (uid: string) => doc(services.db, 'users', uid);
  const exercisesRef = (uid: string) => collection(services.db, 'users', uid, 'exercises');

  return {
    async ensureSeeded(uid, alias, _today) {
      const validAlias = parseAlias(alias);

      // Transacción con lectura (CLAUDE.md, regla 3): ocurre
      // tras un login, que ya necesita red, y garantiza una sola precarga ante
      // doble toque o dos dispositivos.
      return mapped(() =>
        runTransaction(services.db, async (tx) => {
          const user = userRef(uid);
          if ((await tx.get(user)).exists()) return 'existing' as const;

          tx.set(user, {
            alias: validAlias,
            createdAt: serverTimestamp(),
            schemaVersion: SCHEMA_VERSION,
          });
          return 'created' as const;
        }),
      );
    },

    async getProfile(uid) {
      const toProfile = (snapshot: { get(field: string): unknown }) => {
        const alias = snapshot.get('alias');
        const createdAt = snapshot.get('createdAt') as TimestampLike | undefined;
        return typeof alias === 'string'
          ? { alias, createdAt: createdAt?.toMillis() ?? null }
          : null;
      };
      // Caché primero (revisión final FE-1, I2): getDoc va al servidor y con
      // señal mala tarda segundos en caer al caché. Si está, se responde ya y se
      // refresca en segundo plano para que el próximo arranque vea cambios de
      // otro dispositivo.
      const cached = await getDocFromCache(userRef(uid)).catch(() => null);
      const fromCache = cached?.exists() ? toProfile(cached) : null;
      if (fromCache) {
        void getDoc(userRef(uid)).catch(() => {});
        return fromCache;
      }
      return toProfile(await mapped(() => getDoc(userRef(uid))));
    },

    async updateAlias(uid, alias) {
      const validAlias = parseAlias(alias);
      return written(validAlias, [updateDoc(userRef(uid), { alias: validAlias })]);
    },

    async deleteAllData(uid) {
      await mapped(async () => {
        // Orden hijos → padres: si se corta a mitad, no quedan registros huérfanos
        // de un ejercicio ya borrado, y reintentar completa el trabajo.
        const exercises = await getDocs(exercisesRef(uid));
        const entries = await Promise.all(
          exercises.docs.map((exercise) => getDocs(collection(exercise.ref, 'entries'))),
        );
        const refs: DocumentReference[] = [
          ...entries.flatMap((snapshot) => snapshot.docs.map((d) => d.ref)),
          ...exercises.docs.map((d) => d.ref),
          userRef(uid),
        ];
        for (let i = 0; i < refs.length; i += MAX_BATCH_OPS) {
          const batch = writeBatch(services.db);
          for (const ref of refs.slice(i, i + MAX_BATCH_OPS)) batch.delete(ref);
          await batch.commit();
        }
      });
    },

    async isAdmin(uid) {
      // R6 deja leer solo la propia marca. Sin señal y sin caché, o ante cualquier
      // error, el admin entra como atleta hasta el próximo login (009 tech §6).
      try {
        return (await getDoc(doc(services.db, 'admins', uid))).exists();
      } catch {
        return false;
      }
    },
  };
}
