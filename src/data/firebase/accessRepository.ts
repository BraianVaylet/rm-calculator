import {
  collection,
  type DocumentSnapshot,
  doc,
  type Firestore,
  getCountFromServer,
  getDocFromCache,
  getDocFromServer,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import * as z from 'zod/mini';
import { accessStatus } from '../../domain/access';
import { AppError, fromZodError } from '../../domain/errors';
import { accessCodeSchema, accessInputSchema } from '../../domain/schemas';
import type { AccessRepository } from '../ports';
import { errorCodeOf } from './authErrors';
import type { TimestampLike } from './converters';
import { mapFirestoreError } from './firestoreErrors';
import { mapped } from './writes';

// AccessRepository sobre Firestore (DATA-19, 016 tech). El código vive en `accessSecret`, que
// los atletas no pueden leer: al cargarlo se escribe en el propio perfil y las reglas lo
// comparan con el vigente. `access` tiene lo público: la versión y el comentario del profe.

/** `db` se lee en cada operación: cambia tras el logout (ver FirebaseServices). */
export type AccessRepositoryDeps = { readonly db: Firestore };

// Objeto y no el esquema suelto: así el error de campo sale como `code`.
const redeemSchema = z.object({ code: accessCodeSchema });

function toPublic(snapshot: DocumentSnapshot) {
  if (!snapshot.exists()) return null;
  const message = snapshot.get('message');
  return {
    version: snapshot.get('version') as number,
    message: typeof message === 'string' ? message : null,
    publishedAt: (snapshot.get('publishedAt') as TimestampLike | undefined)?.toMillis() ?? 0,
  };
}

function versionOf(profile: DocumentSnapshot | null): number | null {
  const version = profile?.get('accessVersion');
  return typeof version === 'number' ? version : null;
}

export function createAccessRepository(services: AccessRepositoryDeps): AccessRepository {
  const accessRef = () => doc(services.db, 'access', 'current');
  const secretRef = () => doc(services.db, 'accessSecret', 'current');
  const userRef = (uid: string) => doc(services.db, 'users', uid);

  return {
    status: (uid) =>
      mapped(async () => {
        const published = toPublic(await getDocFromServer(accessRef()));
        if (!published) return accessStatus(null, null);
        // Si el perfil guardado ya tiene la versión vigente alcanza con una lectura. Si no,
        // pudo cargarlo en otro dispositivo: se confirma con el servidor.
        const cached = await getDocFromCache(userRef(uid)).catch(() => null);
        const known = accessStatus(published, versionOf(cached));
        if (known.state === 'granted') return known;
        return accessStatus(published, versionOf(await getDocFromServer(userRef(uid))));
      }),

    async redeem(uid, code) {
      const parsed = redeemSchema.safeParse({ code });
      if (!parsed.success) throw fromZodError(parsed.error);
      try {
        // Transacción y no `updateDoc`: sin red falla en lugar de quedar en cola.
        await runTransaction(services.db, async (tx) => {
          const published = toPublic(await tx.get(accessRef()));
          if (!published) return;
          tx.update(userRef(uid), {
            accessCode: parsed.data.code,
            accessVersion: published.version,
            accessAt: serverTimestamp(),
          });
        });
      } catch (error) {
        // Las reglas solo niegan esta escritura si el código no es el vigente.
        if (errorCodeOf(error) === 'permission-denied') throw new AppError('ACCESS_CODE');
        throw mapFirestoreError(error);
      }
    },

    published: () =>
      mapped(async () => {
        const [access, secret] = await Promise.all([
          getDocFromServer(accessRef()),
          getDocFromServer(secretRef()),
        ]);
        const published = toPublic(access);
        return published && secret.exists()
          ? { code: secret.get('code') as string, ...published }
          : null;
      }),

    async publish(input) {
      const parsed = accessInputSchema.safeParse(input);
      if (!parsed.success) throw fromZodError(parsed.error);
      const { code, message } = parsed.data;
      await mapped(() =>
        runTransaction(services.db, async (tx) => {
          const previous = toPublic(await tx.get(accessRef()))?.version ?? 0;
          // La hora y no un contador: si se borran los documentos desde la consola, volver a
          // empezar en 1 dejaría entrar a quien cargó un código viejo.
          const version = Math.max(Date.now(), previous + 1);
          tx.set(accessRef(), { version, message, publishedAt: serverTimestamp() });
          tx.set(secretRef(), { code, version });
        }),
      );
    },

    enabledCount: (version) =>
      mapped(async () => {
        const enabled = query(
          collection(services.db, 'users'),
          where('accessVersion', '==', version),
        );
        return (await getCountFromServer(enabled)).data().count;
      }),
  };
}
