import { AppError } from '../../domain/errors';
import type { WriteResult } from '../ports';
import { mapFirestoreError } from './firestoreErrors';

// Helpers de escritura compartidos por los adaptadores de datos (006 tech §2).

/** La escritura ya está aplicada localmente; `synced` rechaza con SYNC_FAILED. */
export function written<T>(value: T, commits: Promise<void>[]): WriteResult<T> {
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

/** Lo que lanza Firestore sale como AppError (FUN-A10). */
export async function mapped<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    throw mapFirestoreError(error);
  }
}
