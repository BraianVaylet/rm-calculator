import type { FirebaseServices } from '../../src/data/firebase/app';
import { DEMO_PROJECT_ID, EMULATORS } from '../../src/data/firebase/config';
import type { CatalogItem } from '../../src/domain/models';

// Lo que en producción hace el autor desde la consola, contra la API REST del
// emulador y saltando las reglas («Bearer owner» solo existe en el emulador).
// El catálogo es global: los archivos que lo escriben lo vacían antes y después.

const firestoreApi = `http://${EMULATORS.firestore.host}:${EMULATORS.firestore.port}`;
const documents = `/projects/${DEMO_PROJECT_ID}/databases/(default)/documents`;
const OWNER = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };

export function emulatorAdmin(services: FirebaseServices) {
  /** Con `only`, cambia esos campos y deja el resto del documento como está. */
  async function patch(path: string, fields: Record<string, unknown>, only: string[] = []) {
    const mask = only.map((field) => `updateMask.fieldPaths=${field}`).join('&');
    const res = await fetch(`${firestoreApi}/v1${documents}/${path}?${mask}`, {
      method: 'PATCH',
      headers: OWNER,
      body: JSON.stringify({ fields }),
    });
    if (!res.ok) throw new Error(`No se pudo escribir ${path}: ${res.status}`);
  }

  return {
    /**
     * Vacía Firestore del emulador y la caché local del cliente: si no, el primer
     * snapshot traería documentos de un test anterior. El cliente se cierra antes de
     * vaciar: si el borrado le llega con los streams abiertos y se cierra en medio, el
     * SDK falla con INTERNAL ASSERTION c050 y cuelga lo que sigue.
     */
    async clearFirestore() {
      await services.clearLocalData();
      const res = await fetch(`${firestoreApi}/emulator/v1${documents}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`No se pudo vaciar Firestore: ${res.status}`);
    },

    /** Crear `admins/{uid}`. */
    markAdmin: (uid: string) => patch(`admins/${uid}`, {}),

    /**
     * Cambia campos **sin** tocar `updatedAt`, algo que la app nunca hace. Así se prueba que
     * algo no se volvió a leer (plan 017): si el cambio no se ve, no hubo lectura.
     */
    patchSilently: (path: string, fields: Record<string, unknown>) =>
      patch(path, fields, Object.keys(fields)),

    /** Publica un código de acceso como lo hace el profe (R8 y R9). */
    async publishCode(code: string, version = 1) {
      const number = { integerValue: String(version) };
      await patch('accessSecret/current', { code: { stringValue: code }, version: number });
      await patch('access/current', {
        version: number,
        message: { nullValue: null },
        publishedAt: { timestampValue: new Date().toISOString() },
      });
    },

    /** Crea o reemplaza `catalog/{id}` con la forma de R7. */
    putCatalogItem(item: CatalogItem) {
      const now = { timestampValue: new Date().toISOString() };
      return patch(`catalog/${item.id}`, {
        name: { stringValue: item.name },
        gimnastico: { booleanValue: item.gimnastico },
        observacion:
          item.observacion == null ? { nullValue: null } : { stringValue: item.observacion },
        deleted: { booleanValue: item.deleted },
        createdAt: now,
        updatedAt: now,
      });
    },
  };
}
