import type {
  AccountRepository,
  CatalogRepository,
  ErrorCallback,
  ExerciseDetail,
  ExercisesRepository,
  SnapshotMeta,
  WriteResult,
} from '../data/ports';
import {
  prepareCatalogInput,
  prepareCatalogUpdate,
  prepareCreate,
  prepareEntry,
  prepareMeta,
  prepareName,
} from '../domain/commands';
import { canRemoveEntry, pickCurrent, sortEntries } from '../domain/entries';
import { AppError, fromZodError } from '../domain/errors';
import {
  DEFAULT_EXERCISES,
  defaultSeed,
  slugify,
  sortByName,
  toListItem,
} from '../domain/exercises';
import type { CatalogItem, Current, EntryData, ExerciseListItem, RmEntry } from '../domain/models';
import { aliasSchema } from '../domain/schemas';

// Implementación en memoria de AccountRepository, ExercisesRepository y
// CatalogRepository. Cumple los contratos de src/test/contracts/ y simula la red:
// sin señal las escrituras se aplican igual y `synced` espera a `setOnline(true)`.
// No simula permisos: quién puede escribir el catálogo lo prueban las reglas.

type StoredExercise = {
  id: string;
  name: string;
  gimnastico: boolean;
  observacion: string | null;
  dolor: boolean;
  createdAt: number;
  current: Current | null;
  entries: Map<string, RmEntry>;
};

type UserData = { alias: string | null; exercises: Map<string, StoredExercise> };

/** Dueño ficticio de las escrituras del catálogo en la cola de pendientes. */
const CATALOG_OWNER = '__catalog__';

type PendingWrite = { uid: string; exerciseId: string; confirm: () => void };

export class MemoryBackend {
  private users = new Map<string, UserData>();
  private catalogItems = new Map<string, CatalogItem>();
  private admins = new Set<string>();
  private pending = new Set<PendingWrite>();
  private listeners = new Set<() => void>();
  private online = true;
  private lastTime = 0;
  private lastId = 0;

  readonly account: AccountRepository = {
    ensureSeeded: async (uid, alias, today) => {
      this.requireNetwork();
      const parsed = aliasSchema.safeParse(alias);
      if (!parsed.success) throw fromZodError(parsed.error);
      const user = this.user(uid);
      // Sin await antes de este punto: dos llamadas en paralelo no se intercalan.
      if (user.alias != null) return 'existing';
      user.alias = parsed.data;
      for (const seed of defaultSeed(today)) {
        const exercise = this.newExercise(
          { name: seed.name, gimnastico: false, observacion: null, dolor: false },
          seed.entry,
        );
        user.exercises.set(exercise.id, exercise);
      }
      this.notify();
      return 'created';
    },
    getProfile: async (uid) => {
      const alias = this.users.get(uid)?.alias;
      return alias == null ? null : { alias };
    },
    deleteAllData: async (uid) => {
      this.requireNetwork();
      this.users.delete(uid);
      this.notify();
    },
    isAdmin: async (uid) => this.online && this.admins.has(uid),
  };

  readonly catalog: CatalogRepository = {
    watch: (onData, onError) =>
      this.watch(
        onError,
        () => {
          const items = sortByName([...this.catalogItems.values()]).map((item) => ({ ...item }));
          return [items, { pending: this.hasPending(CATALOG_OWNER) }] as const;
        },
        onData,
      ),
    create: async (input) => {
      const data = prepareCatalogInput(input);
      const id = this.newId('cat');
      this.catalogItems.set(id, { id, ...data, deleted: false });
      return this.commit(CATALOG_OWNER, id, id);
    },
    update: async (id, input) => {
      const item = this.findCatalogItem(id);
      Object.assign(item, prepareCatalogUpdate(input));
      return this.commit(CATALOG_OWNER, id, undefined);
    },
    remove: async (id) => {
      this.findCatalogItem(id).deleted = true;
      return this.commit(CATALOG_OWNER, id, undefined);
    },
    ensureSeeded: async () => {
      this.requireNetwork();
      // Sin await antes de este punto: dos llamadas en paralelo no se intercalan.
      if (this.catalogItems.has(slugify(DEFAULT_EXERCISES[0]))) return 'existing';
      for (const name of DEFAULT_EXERCISES) {
        const id = slugify(name);
        this.catalogItems.set(id, {
          id,
          name,
          gimnastico: false,
          observacion: null,
          deleted: false,
        });
      }
      this.notify();
      return 'created';
    },
  };

  /** Marca `uid` como el profe (lo que en Firestore es crear `admins/{uid}`). */
  setAdmin(uid: string) {
    this.admins.add(uid);
  }

  /** Simula la conectividad. Al volver la señal se confirman las escrituras pendientes. */
  setOnline(online: boolean) {
    this.online = online;
    if (online) for (const write of [...this.pending]) write.confirm();
  }

  get pendingCount() {
    return this.pending.size;
  }

  exercisesFor(uid: string): ExercisesRepository {
    const find = (id: string) => {
      const exercise = this.users.get(uid)?.exercises.get(id);
      if (!exercise) throw new AppError('ERROR');
      return exercise;
    };
    const recalc = (exercise: StoredExercise) => {
      exercise.current = pickCurrent([...exercise.entries.values()]);
    };

    return {
      watchList: (onData, onError) =>
        this.watch(
          onError,
          () => {
            const exercises = [...(this.users.get(uid)?.exercises.values() ?? [])];
            const items: ExerciseListItem[] = exercises.map((e) => toListItem(toExercise(e)));
            return [sortByName(items), { pending: this.hasPending(uid) }] as const;
          },
          onData,
        ),

      watchDetail: (id, onData, onError) =>
        this.watch(
          onError,
          () => {
            const exercise = this.users.get(uid)?.exercises.get(id);
            return [
              exercise ? toDetail(exercise) : null,
              { pending: this.hasPending(uid, id) },
            ] as const;
          },
          onData,
        ),

      create: async (input) => {
        const { exercise: data, entry } = prepareCreate(input);
        const exercise = this.newExercise(data, entry);
        this.user(uid).exercises.set(exercise.id, exercise);
        return this.commit(uid, exercise.id, exercise.id);
      },

      rename: async (id, name) => {
        const exercise = find(id);
        exercise.name = prepareName(name);
        return this.commit(uid, id, undefined);
      },

      updateMeta: async (id, meta) => {
        const exercise = find(id);
        // EJE-A16: el modo cambia la vista; registros y current quedan como están.
        Object.assign(exercise, prepareMeta(meta));
        return this.commit(uid, id, undefined);
      },

      remove: async (id) => {
        find(id);
        this.users.get(uid)?.exercises.delete(id);
        return this.commit(uid, id, undefined);
      },

      addEntry: async (id, input) => {
        const exercise = find(id);
        const entry: RmEntry = {
          ...prepareEntry(exercise.gimnastico, input),
          id: this.newId('en'),
          createdAt: this.now(),
        };
        exercise.entries.set(entry.id, entry);
        recalc(exercise);
        return this.commit(uid, id, entry.id);
      },

      updateEntry: async (id, entryId, input) => {
        const exercise = find(id);
        const previous = exercise.entries.get(entryId);
        if (!previous) throw new AppError('ERROR');
        const data = prepareEntry(exercise.gimnastico, input);
        exercise.entries.set(entryId, { ...data, id: entryId, createdAt: previous.createdAt });
        recalc(exercise);
        return this.commit(uid, id, undefined);
      },

      removeEntry: async (id, entryId) => {
        const exercise = find(id);
        if (!exercise.entries.has(entryId)) throw new AppError('ERROR');
        if (!canRemoveEntry(exercise.entries.size)) throw new AppError('LAST_ENTRY');
        exercise.entries.delete(entryId);
        recalc(exercise);
        return this.commit(uid, id, undefined);
      },
    };
  }

  // ───────────────────────── internos ─────────────────────────

  private findCatalogItem(id: string): CatalogItem {
    const item = this.catalogItems.get(id);
    if (!item) throw new AppError('ERROR');
    return item;
  }

  private user(uid: string): UserData {
    let user = this.users.get(uid);
    if (!user) {
      user = { alias: null, exercises: new Map() };
      this.users.set(uid, user);
    }
    return user;
  }

  private requireNetwork() {
    if (!this.online) throw new AppError('NETWORK');
  }

  /** Reloj estrictamente creciente: desempata registros cargados en el mismo ms. */
  private now() {
    this.lastTime = Math.max(Date.now(), this.lastTime + 1);
    return this.lastTime;
  }

  private newId(prefix: string) {
    this.lastId += 1;
    return `${prefix}-${this.lastId}`;
  }

  private newExercise(
    data: Pick<StoredExercise, 'name' | 'gimnastico' | 'observacion' | 'dolor'>,
    first: EntryData,
  ): StoredExercise {
    const entry: RmEntry = { ...first, id: this.newId('en'), createdAt: this.now() };
    return {
      ...data,
      id: this.newId('ex'),
      createdAt: entry.createdAt,
      current: pickCurrent([entry]),
      entries: new Map([[entry.id, entry]]),
    };
  }

  private hasPending(uid: string, exerciseId?: string) {
    for (const write of this.pending) {
      if (write.uid === uid && (exerciseId == null || write.exerciseId === exerciseId)) return true;
    }
    return false;
  }

  /** La escritura ya está aplicada: avisa a los observadores y arma su `synced`. */
  private commit<T>(uid: string, exerciseId: string, value: T): WriteResult<T> {
    let resolve!: () => void;
    const synced = new Promise<void>((r) => {
      resolve = r;
    });
    const write: PendingWrite = {
      uid,
      exerciseId,
      confirm: () => {
        if (!this.pending.delete(write)) return;
        this.notify();
        resolve();
      },
    };
    this.pending.add(write);
    this.notify();
    if (this.online) queueMicrotask(write.confirm);
    return { value, synced };
  }

  private notify() {
    for (const listener of this.listeners) queueMicrotask(listener);
  }

  /** Emite una vez al suscribirse y después en cada cambio, siempre en otra microtarea. */
  private watch<T>(
    _onError: ErrorCallback,
    read: () => readonly [T, SnapshotMeta],
    onData: (value: T, meta: SnapshotMeta) => void,
  ) {
    let active = true;
    const emit = () => {
      if (!active) return;
      const [value, meta] = read();
      onData(value, meta);
    };
    this.listeners.add(emit);
    queueMicrotask(emit);
    return () => {
      active = false;
      this.listeners.delete(emit);
    };
  }
}

function toExercise(stored: StoredExercise) {
  const { entries: _entries, createdAt: _createdAt, ...exercise } = stored;
  return { ...exercise, current: stored.current && { ...stored.current } };
}

function toDetail(stored: StoredExercise): ExerciseDetail {
  return {
    id: stored.id,
    name: stored.name,
    gimnastico: stored.gimnastico,
    createdAt: stored.createdAt,
    observacion: stored.observacion,
    dolor: stored.dolor,
    entries: sortEntries([...stored.entries.values()]).map((e) => ({ ...e })),
  };
}
