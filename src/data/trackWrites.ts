import type { PendingTracker } from './pendingTracker';
import type {
  AccountRepository,
  CatalogRepository,
  ExercisesRepository,
  WriteResult,
} from './ports';

// Decorador: registra en el tracker de la app el `synced` de cada escritura
// (006 tech §3). Lo usan la app y los fakes, así las pantallas no tienen que
// acordarse de hacerlo. Lo que falla antes de escribir (validación,
// LAST_ENTRY) rechaza la promesa externa y no se registra.
function trackerOf(tracker: PendingTracker) {
  return async <T>(write: Promise<WriteResult<T>>): Promise<WriteResult<T>> => {
    const result = await write;
    tracker.track(result.synced);
    return result;
  };
}

export function trackWrites(
  repo: ExercisesRepository,
  tracker: PendingTracker,
): ExercisesRepository {
  const tracked = trackerOf(tracker);

  return {
    watchList: (onData, onError) => repo.watchList(onData, onError),
    watchDetail: (id, onData, onError) => repo.watchDetail(id, onData, onError),
    create: (input) => tracked(repo.create(input)),
    rename: (id, name) => tracked(repo.rename(id, name)),
    updateMeta: (id, meta) => tracked(repo.updateMeta(id, meta)),
    remove: (id) => tracked(repo.remove(id)),
    addEntry: (id, input) => tracked(repo.addEntry(id, input)),
    updateEntry: (id, entryId, input) => tracked(repo.updateEntry(id, entryId, input)),
    removeEntry: (id, entryId) => tracked(repo.removeEntry(id, entryId)),
    addSerie: (id, entryId, input) => tracked(repo.addSerie(id, entryId, input)),
    removeSerie: (id, entryId, serie) => tracked(repo.removeSerie(id, entryId, serie)),
    keepOrphan: (id) => tracked(repo.keepOrphan(id)),
  };
}

/** Lo mismo para la cuenta: el alias se puede cambiar sin señal (ACC-A15). */
export function trackAccountWrites(
  repo: AccountRepository,
  tracker: PendingTracker,
): AccountRepository {
  const tracked = trackerOf(tracker);
  return {
    ensureSeeded: (uid, alias, today) => repo.ensureSeeded(uid, alias, today),
    getProfile: (uid) => repo.getProfile(uid),
    updateAlias: (uid, alias) => tracked(repo.updateAlias(uid, alias)),
    deleteAllData: (uid) => repo.deleteAllData(uid),
    isAdmin: (uid) => repo.isAdmin(uid),
  };
}

/** Lo mismo para el catálogo: las escrituras del profe también son pendientes (009 tech §6). */
export function trackCatalogWrites(
  repo: CatalogRepository,
  tracker: PendingTracker,
): CatalogRepository {
  const tracked = trackerOf(tracker);
  return {
    watch: (onData, onError) => repo.watch(onData, onError),
    create: (input) => tracked(repo.create(input)),
    update: (id, input) => tracked(repo.update(id, input)),
    remove: (id) => tracked(repo.remove(id)),
    ensureSeeded: () => repo.ensureSeeded(),
  };
}
