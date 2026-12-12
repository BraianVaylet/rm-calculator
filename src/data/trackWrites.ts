import type { PendingTracker } from './pendingTracker';
import type { ExercisesRepository, WriteResult } from './ports';

// Decorador: registra en el tracker de la app el `synced` de cada escritura
// (006 tech §3). Lo usan la app y los fakes, así las pantallas no tienen que
// acordarse de hacerlo. Lo que falla antes de escribir (validación,
// LAST_ENTRY) rechaza la promesa externa y no se registra.
export function trackWrites(
  repo: ExercisesRepository,
  tracker: PendingTracker,
): ExercisesRepository {
  const tracked = async <T>(write: Promise<WriteResult<T>>): Promise<WriteResult<T>> => {
    const result = await write;
    tracker.track(result.synced);
    return result;
  };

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
  };
}
