import type {
  AccessRepository,
  AccountRepository,
  AthletesRepository,
  CatalogRepository,
  ErrorCallback,
  ExerciseDetail,
  ExercisesRepository,
  PublishedAccess,
  SnapshotMeta,
  WriteResult,
} from '../data/ports';
import { accessStatus } from '../domain/access';
import { buildAthleteExercises, summarizeAthletes } from '../domain/athletes';
import {
  prepareCatalogInput,
  prepareCatalogUpdate,
  prepareCreate,
  prepareEntry,
  prepareMeta,
  prepareName,
  prepareSerie,
} from '../domain/commands';
import { canRemoveEntry, pickCurrent, sortEntries } from '../domain/entries';
import { AppError, fromZodError } from '../domain/errors';
import { DEFAULT_EXERCISES, mergeExercises, slugify, sortByName } from '../domain/exercises';
import type { CatalogItem, Current, EntryData, ExerciseSource } from '../domain/models';
import { accessCodeSchema, accessInputSchema, aliasSchema } from '../domain/schemas';
import type { RmWithSeries } from '../domain/series';

// Implementación en memoria de AccountRepository, ExercisesRepository y
// CatalogRepository. Cumple los contratos de src/test/contracts/ y simula la red:
// sin señal las escrituras se aplican igual y `synced` espera a `setOnline(true)`.
// No simula permisos: quién puede escribir el catálogo lo prueban las reglas.

/**
 * Documento `users/{uid}/exercises/{id}`. En un vínculo (`source: 'catalog'`) nombre,
 * modo y observación no se usan: salen del catálogo.
 */
type StoredExercise = {
  id: string;
  source: ExerciseSource;
  name: string;
  gimnastico: boolean;
  observacion: string | null;
  dolor: boolean;
  createdAt: number;
  current: Current | null;
  entries: Map<string, RmWithSeries>;
};

type StoredCatalogItem = CatalogItem & { createdAt: number };

/** A qué apunta un id del atleta: un propio, o un ítem del catálogo con su vínculo si hay. */
type Target =
  | { kind: 'own'; exercise: StoredExercise }
  | { kind: 'catalog'; item: StoredCatalogItem; link: StoredExercise | undefined };

type UserData = {
  alias: string | null;
  createdAt: number | null;
  /** Versión del último código de acceso que cargó. */
  accessVersion: number | null;
  exercises: Map<string, StoredExercise>;
};

/** Dueños ficticios en la cola de pendientes: el catálogo y los perfiles. */
const CATALOG_OWNER = '__catalog__';
const PROFILE_OWNER = '__profile__';

type PendingWrite = { uid: string; exerciseId: string; confirm: () => void };

export class MemoryBackend {
  private users = new Map<string, UserData>();
  private catalogItems = new Map<string, StoredCatalogItem>();
  private admins = new Set<string>();
  private code: PublishedAccess | null = null;
  private pending = new Set<PendingWrite>();
  private listeners = new Set<() => void>();
  private online = true;
  private lastTime = 0;
  private lastId = 0;

  readonly account: AccountRepository = {
    // 009 tech §3: crea solo el perfil; los ejercicios base están en el catálogo.
    ensureSeeded: async (uid, alias, _today) => {
      this.requireNetwork();
      const parsed = aliasSchema.safeParse(alias);
      if (!parsed.success) throw fromZodError(parsed.error);
      const user = this.user(uid);
      // Sin await antes de este punto: dos llamadas en paralelo no se intercalan.
      if (user.alias != null) return 'existing';
      user.alias = parsed.data;
      user.createdAt = this.now();
      this.notify();
      return 'created';
    },
    getProfile: async (uid) => {
      const user = this.users.get(uid);
      return user?.alias == null ? null : { alias: user.alias, createdAt: user.createdAt };
    },
    deleteAllData: async (uid) => {
      this.requireNetwork();
      this.users.delete(uid);
      this.notify();
    },
    isAdmin: async (uid) => this.online && this.admins.has(uid),
    updateAlias: async (uid, alias) => {
      const parsed = aliasSchema.safeParse(alias);
      if (!parsed.success) {
        throw new AppError('VALIDATION', { alias: parsed.error.issues.map((i) => i.message) });
      }
      this.user(uid).alias = parsed.data;
      return this.commit(PROFILE_OWNER, uid, parsed.data);
    },
  };

  /** Spec 016. No simula permisos: que un atleta no lee el código lo prueban las reglas. */
  readonly access: AccessRepository = {
    status: async (uid) => {
      this.requireNetwork();
      return accessStatus(this.code, this.users.get(uid)?.accessVersion ?? null);
    },
    redeem: async (uid, code) => {
      const parsed = accessCodeSchema.safeParse(code);
      if (!parsed.success) {
        throw new AppError('VALIDATION', { code: parsed.error.issues.map((i) => i.message) });
      }
      this.requireNetwork();
      if (!this.code) return;
      if (parsed.data !== this.code.code) throw new AppError('ACCESS_CODE');
      this.user(uid).accessVersion = this.code.version;
    },
    published: async () => {
      this.requireNetwork();
      return this.code && { ...this.code };
    },
    publish: async (input) => {
      const parsed = accessInputSchema.safeParse(input);
      if (!parsed.success) throw fromZodError(parsed.error);
      this.requireNetwork();
      const version = Math.max(this.now(), (this.code?.version ?? 0) + 1);
      this.code = { ...parsed.data, version, publishedAt: Date.now() };
    },
    enabledCount: async (version) => {
      this.requireNetwork();
      return [...this.users.values()].filter((user) => user.accessVersion === version).length;
    },
  };

  readonly catalog: CatalogRepository = {
    watch: (onData, onError) =>
      this.watch(
        onError,
        () => {
          const items = sortByName([...this.catalogItems.values()]).map(toCatalogItem);
          return [items, { pending: this.hasPending(CATALOG_OWNER) }] as const;
        },
        onData,
      ),
    create: async (input) => {
      const data = prepareCatalogInput(input);
      const id = this.newId('cat');
      this.catalogItems.set(id, { id, ...data, deleted: false, createdAt: this.now() });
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
          createdAt: this.now(),
        });
      }
      this.notify();
      return 'created';
    },
  };

  /** MEJ-A10, A11, A13: el profe lee a los atletas; quien no es admin, como las reglas, falla. */
  readonly athletes: AthletesRepository = {
    list: async (adminUid) => {
      if (!this.admins.has(adminUid)) throw new AppError('ERROR');
      const users = [...this.users];
      const data = summarizeAthletes({
        adminUid,
        accessVersion: this.code?.version ?? null,
        profiles: users.flatMap(([uid, user]) =>
          user.alias == null ? [] : [{ uid, alias: user.alias, accessVersion: user.accessVersion }],
        ),
        exercises: users.flatMap(([uid, user]) =>
          [...user.exercises.values()].map((e) => ({
            uid,
            id: e.id,
            source: e.source,
            gimnastico: e.source === 'own' ? e.gimnastico : null,
            current: e.current,
          })),
        ),
        catalog: [...this.catalogItems.values()].map(toCatalogItem),
      });
      return { data, readAt: Date.now() };
    },
    load: async (uid) => {
      const user = this.users.get(uid);
      const data = buildAthleteExercises({
        exercises: [...(user?.exercises.values() ?? [])].map((e) => ({
          id: e.id,
          source: e.source,
          name: e.source === 'own' ? e.name : null,
          gimnastico: e.source === 'own' ? e.gimnastico : null,
        })),
        entries: [...(user?.exercises.values() ?? [])].flatMap((e) =>
          // Las series son del atleta: el profe no las recibe (018).
          [...e.entries.values()].map(({ series: _, ...entry }) => ({
            ...entry,
            exerciseId: e.id,
          })),
        ),
        catalog: [...this.catalogItems.values()].map(toCatalogItem),
      });
      return { data, readAt: Date.now() };
    },
  };

  /** Lo que hace el profe desde su cuenta: crea o reemplaza un ítem del catálogo. */
  putCatalogItem(item: CatalogItem) {
    const createdAt = this.catalogItems.get(item.id)?.createdAt ?? this.now();
    this.catalogItems.set(item.id, { ...item, createdAt });
    this.notify();
  }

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
    const mine = () => this.users.get(uid)?.exercises ?? new Map<string, StoredExercise>();
    const resolve = (id: string): Target => {
      const exercise = mine().get(id);
      if (exercise?.source === 'own') return { kind: 'own', exercise };
      const item = this.catalogItems.get(id);
      if (item) return { kind: 'catalog', item, link: exercise };
      throw new AppError('ERROR');
    };
    /** Dónde están las marcas: el propio o el vínculo (si el atleta ya registró). */
    const holder = (target: Target) => (target.kind === 'own' ? target.exercise : target.link);
    const ownOnly = (target: Target) => {
      if (target.kind === 'catalog') throw new AppError('CATALOG_READ_ONLY');
      return target.exercise;
    };
    const findEntry = (id: string, entryId: string) => {
      const entry = holder(resolve(id))?.entries.get(entryId);
      if (!entry) throw new AppError('ERROR');
      return entry;
    };
    const recalc = (exercise: StoredExercise) => {
      exercise.current = pickCurrent([...exercise.entries.values()]);
    };

    return {
      watchList: (onData, onError) =>
        this.watch(
          onError,
          () => {
            const stored = [...mine().values()];
            const items = mergeExercises(
              [...this.catalogItems.values()],
              stored.filter((e) => e.source === 'own').map(toExercise),
              stored
                .filter((e) => e.source === 'catalog')
                .map((e) => ({ id: e.id, current: e.current && { ...e.current } })),
            );
            const pending = this.hasPending(uid) || this.hasPending(CATALOG_OWNER);
            return [items, { pending }] as const;
          },
          onData,
        ),

      watchDetail: (id, onData, onError) =>
        this.watch(
          onError,
          () => {
            const exercise = mine().get(id);
            const item = this.catalogItems.get(id);
            let value: ExerciseDetail | null = null;
            if (exercise?.source === 'own') value = toDetail(exercise);
            else if (item && !(item.deleted && !exercise)) value = toCatalogDetail(item, exercise);
            return [value, { pending: this.hasPending(uid, id) }] as const;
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
        const exercise = ownOnly(resolve(id));
        exercise.name = prepareName(name);
        return this.commit(uid, id, undefined);
      },

      updateMeta: async (id, meta) => {
        const exercise = ownOnly(resolve(id));
        // EJE-A16: el modo cambia la vista; registros y current quedan como están.
        Object.assign(exercise, prepareMeta(meta));
        return this.commit(uid, id, undefined);
      },

      remove: async (id) => {
        // En uno del catálogo se va el vínculo con sus marcas; el ítem del profe queda.
        resolve(id);
        mine().delete(id);
        return this.commit(uid, id, undefined);
      },

      addEntry: async (id, input) => {
        const target = resolve(id);
        const gimnastico =
          target.kind === 'own' ? target.exercise.gimnastico : target.item.gimnastico;
        const data = prepareEntry(gimnastico, input);
        const exercise = holder(target) ?? this.newLink(uid, id);
        const entry = { ...data, id: this.newId('en'), createdAt: this.now(), series: [] };
        exercise.entries.set(entry.id, entry);
        recalc(exercise);
        return this.commit(uid, id, entry.id);
      },

      updateEntry: async (id, entryId, input) => {
        const target = resolve(id);
        const exercise = holder(target);
        const previous = exercise?.entries.get(entryId);
        if (!exercise || !previous) throw new AppError('ERROR');
        const gimnastico =
          target.kind === 'own' ? target.exercise.gimnastico : target.item.gimnastico;
        const data = prepareEntry(gimnastico, input);
        exercise.entries.set(entryId, { ...previous, ...data });
        recalc(exercise);
        return this.commit(uid, id, undefined);
      },

      removeEntry: async (id, entryId) => {
        const target = resolve(id);
        const exercise = holder(target);
        if (!exercise?.entries.has(entryId)) throw new AppError('ERROR');
        // REG-A14 vale solo para los propios: en uno del catálogo el último se borra (CAT-A10).
        if (target.kind === 'own' && !canRemoveEntry(exercise.entries.size)) {
          throw new AppError('LAST_ENTRY');
        }
        exercise.entries.delete(entryId);
        if (exercise.entries.size === 0) mine().delete(id);
        else recalc(exercise);
        return this.commit(uid, id, undefined);
      },

      addSerie: async (id, entryId, input) => {
        const entry = findEntry(id, entryId);
        const serie = { id: this.newId('se'), ...prepareSerie(input) };
        entry.series = [...entry.series, serie];
        return this.commit(uid, id, serie.id);
      },

      removeSerie: async (id, entryId, serie) => {
        const entry = findEntry(id, entryId);
        entry.series = entry.series.filter((s) => s.id !== serie.id);
        return this.commit(uid, id, undefined);
      },

      keepOrphan: async (id) => {
        const target = resolve(id);
        if (target.kind !== 'catalog' || !target.link || !target.item.deleted) {
          throw new AppError('ERROR');
        }
        const { item, link } = target;
        Object.assign(link, {
          source: 'own',
          name: item.name,
          gimnastico: item.gimnastico,
          observacion: item.observacion,
          dolor: false,
        });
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
      user = { alias: null, createdAt: null, accessVersion: null, exercises: new Map() };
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

  /** Vínculo vacío a un ítem del catálogo: lo crea el primer registro (CAT-A9). */
  private newLink(uid: string, id: string): StoredExercise {
    const link: StoredExercise = {
      id,
      source: 'catalog',
      name: '',
      gimnastico: false,
      observacion: null,
      dolor: false,
      createdAt: this.now(),
      current: null,
      entries: new Map(),
    };
    this.user(uid).exercises.set(id, link);
    return link;
  }

  private newExercise(
    data: Pick<StoredExercise, 'name' | 'gimnastico' | 'observacion' | 'dolor'>,
    first: EntryData,
  ): StoredExercise {
    const entry: RmWithSeries = {
      ...first,
      id: this.newId('en'),
      createdAt: this.now(),
      series: [],
    };
    return {
      ...data,
      id: this.newId('ex'),
      source: 'own',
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

function toCatalogItem({ createdAt: _createdAt, ...item }: StoredCatalogItem): CatalogItem {
  return item;
}

function toExercise(stored: StoredExercise) {
  const { entries: _entries, createdAt: _createdAt, source: _source, ...exercise } = stored;
  return { ...exercise, current: stored.current && { ...stored.current } };
}

/** Copias: quien las recibe no puede cambiar lo guardado. */
function copyEntries(stored: StoredExercise): RmWithSeries[] {
  return sortEntries([...stored.entries.values()]).map((entry) => ({
    ...entry,
    series: entry.series.map((serie) => ({ ...serie })),
  }));
}

function toDetail(stored: StoredExercise): ExerciseDetail {
  return {
    id: stored.id,
    name: stored.name,
    gimnastico: stored.gimnastico,
    createdAt: stored.createdAt,
    observacion: stored.observacion,
    dolor: stored.dolor,
    entries: copyEntries(stored),
    source: 'own',
    orphaned: false,
  };
}

/** Uno del catálogo: lo del profe más las marcas del vínculo, si hay. */
function toCatalogDetail(
  item: StoredCatalogItem,
  link: StoredExercise | undefined,
): ExerciseDetail {
  return {
    id: item.id,
    name: item.name,
    gimnastico: item.gimnastico,
    createdAt: link?.createdAt ?? item.createdAt,
    observacion: item.observacion,
    dolor: false,
    entries: link ? copyEntries(link) : [],
    source: 'catalog',
    orphaned: item.deleted,
  };
}
