import { type DocumentSnapshot, Timestamp } from 'firebase/firestore';

// Versión de un documento: su `updatedAt` completo, como texto que se puede guardar
// (spec 017). Las reglas lo exigen igual a la hora del servidor en cada escritura.

/** `null` si el documento no existe o su última escritura está sin confirmar. */
export function docVersion(snap: DocumentSnapshot): string | null {
  const updatedAt: unknown = snap.get('updatedAt', { serverTimestamps: 'none' });
  return updatedAt instanceof Timestamp ? `${updatedAt.seconds}.${updatedAt.nanoseconds}` : null;
}

export function versionTimestamp(version: string): Timestamp {
  const [seconds = 0, nanoseconds = 0] = version.split('.').map(Number);
  return new Timestamp(seconds, nanoseconds);
}

/** La más nueva de todas; `null` si no hay ninguna. */
export function newestVersion(versions: readonly (string | null)[]): string | null {
  return versions.reduce((newest, version) => {
    if (!version) return newest;
    if (!newest) return version;
    return versionTimestamp(version) > versionTimestamp(newest) ? version : newest;
  }, null);
}
