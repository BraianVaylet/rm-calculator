import type { Access } from '../domain/access';
import type { AthleteExercise, AthletesOverview } from '../domain/athletes';
import { isAppError } from '../domain/errors';
import { isToday } from '../domain/format';
import type { CatalogItem, ExerciseListItem } from '../domain/models';
import type { RmWithSeries } from '../domain/series';
import type {
  AthletesRepository,
  AuthUser,
  ExerciseDetail,
  ExercisesRepository,
  Reading,
} from './ports';

// Copia local de la sesión y de lo último visto (spec 012, MEJ-A7, A8).
//
// Al abrir la app, Auth valida la cuenta contra la red antes de emitir el usuario
// y Firestore no sirve su caché hasta conocerlo: con señal mala, segundos de
// spinner. Con esta copia la app entra al instante con lo último que vio y se
// actualiza sola cuando llega lo nuevo (stale-while-revalidate). Sin Firebase: es
// un decorador del puerto, la UI no se entera.

/** Lo que hace falta para entrar sin esperar a Auth: la `SessionUser` sin `roleKnown`. */
export type SessionSnapshot = AuthUser & {
  alias: string;
  isAdmin: boolean;
  /** Alta de la cuenta en ms (USO-A11); `null` si no se conoce. */
  accountCreatedAt: number | null;
};

/** `checking` no se guarda: es no saber. */
export type KnownAccess = Exclude<Access, { state: 'checking' }>;

/** Un ítem del catálogo tal como se lee: con su alta en ms, `null` si está sin confirmar. */
export type CatalogRecord = CatalogItem & { createdAt: number | null };

/**
 * `version` es la hora del servidor (`updatedAt`) de lo último que incluye la copia, como
 * `segundos.nanosegundos`: en milisegundos perdería precisión y lo último volvería siempre.
 */
export type CatalogCopy = {
  items: CatalogRecord[];
  version: string;
  /** Última lectura completa, en ms de este dispositivo. */
  fullAt: number;
};

/** `version` es el `updatedAt` del ejercicio, que cambia con cada marca. */
export type HistoryCopy = { version: string; entries: RmWithSeries[] };

/**
 * Lo que los adaptadores guardan para pedir solo lo que cambió (spec 017). Se guarda solo
 * lo confirmado por el servidor; lo pendiente vive en la caché de Firestore.
 */
export interface LocalCopies {
  readCatalog(): CatalogCopy | null;
  writeCatalog(copy: CatalogCopy): void;
  readHistory(uid: string, id: string): HistoryCopy | null;
  /** `null` la borra: el ejercicio ya no tiene marcas. */
  writeHistory(uid: string, id: string, copy: HistoryCopy | null): void;
}

export interface LocalSnapshot extends LocalCopies {
  readSession(): SessionSnapshot | null;
  writeSession(session: SessionSnapshot): void;
  /** Lo último que se supo del código de acceso (ACC-A6); `null` si no se sabe nada. */
  readAccess(uid: string): KnownAccess | null;
  writeAccess(uid: string, access: KnownAccess): void;
  /**
   * Copia de la lista, para el primer render: la pantalla ya mide lo que medía y se puede
   * restaurar la posición (USO-A17). `undefined` si no hay.
   */
  readList(uid: string): ExerciseListItem[] | undefined;
  /** `watchList` y `watchDetail` emiten primero la copia, si hay, y la renuevan. */
  wrapExercises(uid: string, repo: ExercisesRepository): ExercisesRepository;
  /** `list` y `load` van al servidor una vez por día; después responden con la copia (ATL-A7). */
  wrapAthletes(repo: AthletesRepository): AthletesRepository;
  /** Borra la sesión y todas las copias (logout, baja, otra cuenta). Deja las preferencias. */
  clear(): void;
}

/** Subconjunto de `Storage` que se usa: `localStorage` en la app, memoria en tests. */
export type SnapshotStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key'> & {
  readonly length: number;
};

// La versión va en la clave: si cambia la forma, las copias viejas se ignoran y se borran
// al arrancar. v2 (DATA-17): alta de la cuenta y de cada ejercicio del catálogo.
const PREFIX = 'rmdq:v2:';
const OLD_PREFIXES = ['rmdq:v1:'];
const SESSION_KEY = `${PREFIX}session`;
const accessKey = (uid: string) => `${PREFIX}${uid}:access`;
const listKey = (uid: string) => `${PREFIX}${uid}:list`;
const detailKey = (uid: string, id: string) => `${PREFIX}${uid}:detail:${id}`;
const historyKey = (uid: string, id: string) => `${PREFIX}${uid}:history:${id}`;
const CATALOG_KEY = `${PREFIX}catalog`;
const athletesKey = (adminUid: string) => `${PREFIX}${adminUid}:athletes`;
const ATHLETE_PREFIX = `${PREFIX}athlete:`;
const athleteKey = (uid: string) => `${ATHLETE_PREFIX}${uid}`;

function isSession(value: unknown): value is SessionSnapshot {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  const nullableString = (x: unknown) => x === null || typeof x === 'string';
  return (
    typeof v.uid === 'string' &&
    typeof v.alias === 'string' &&
    typeof v.isAdmin === 'boolean' &&
    typeof v.emailVerified === 'boolean' &&
    (v.accountCreatedAt === null || typeof v.accountCreatedAt === 'number') &&
    (v.provider === 'google' || v.provider === 'password') &&
    nullableString(v.email) &&
    nullableString(v.displayName)
  );
}

function isKnownAccess(value: unknown): value is KnownAccess {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  if (v.state === 'allowed') return true;
  return v.state === 'required' && (v.message === null || typeof v.message === 'string');
}

function isReading<T>(value: unknown, isData: (data: unknown) => data is T): value is Reading<T> {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.readAt === 'number' && isData(v.data);
}

function isOverview(value: unknown): value is AthletesOverview {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  // Sin `access` (que es `null` sin código publicado) o sin `counts`, la copia es de una
  // versión anterior.
  return (
    Array.isArray(v.athletes) &&
    Array.isArray(v.exercises) &&
    v.access !== undefined &&
    v.counts !== undefined
  );
}

const isExerciseList = (value: unknown): value is AthleteExercise[] => Array.isArray(value);

const isVersion = (value: unknown) => typeof value === 'string' && /^\d+\.\d+$/.test(value);

function isCatalogCopy(value: unknown): value is CatalogCopy {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return Array.isArray(v.items) && isVersion(v.version) && typeof v.fullAt === 'number';
}

/**
 * Los registros guardados por una versión anterior a las series no traen el campo (018 tech
 * §6). Se descartan y se leen de nuevo: cambiar `PREFIX` borraría también el resto.
 */
const isEntries = (value: unknown): value is RmWithSeries[] =>
  Array.isArray(value) && value.every((entry) => Array.isArray(entry?.series));

function isHistoryCopy(value: unknown): value is HistoryCopy {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return isEntries(v.entries) && isVersion(v.version);
}

const isDetail = (value: unknown): value is ExerciseDetail =>
  typeof value === 'object' && value !== null && 'entries' in value && isEntries(value.entries);

export function createLocalSnapshot(storage: SnapshotStorage | null): LocalSnapshot {
  // Todo acceso va en try/catch: sin almacenamiento (modo privado, cuota) la app
  // arranca como siempre, esperando a Auth.
  function read(key: string): unknown {
    try {
      const raw = storage?.getItem(key);
      return raw == null ? undefined : JSON.parse(raw);
    } catch {
      return undefined;
    }
  }

  function write(key: string, value: unknown) {
    try {
      if (value === null) storage?.removeItem(key);
      else storage?.setItem(key, JSON.stringify(value));
    } catch {
      // Sin copia, el próximo arranque espera a la red: se pierde velocidad, no datos.
    }
  }

  function readList(uid: string): ExerciseListItem[] | undefined {
    const value = read(listKey(uid));
    return Array.isArray(value) ? (value as ExerciseListItem[]) : undefined;
  }

  function removeKeys(prefix: string) {
    try {
      if (!storage) return;
      const keys: string[] = [];
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (key?.startsWith(prefix)) keys.push(key);
      }
      for (const key of keys) storage.removeItem(key);
    } catch {
      // Sin almacenamiento no había nada guardado.
    }
  }

  // Lecturas de «Atletas» en curso, por clave. `clear` las olvida: la que llega después
  // de cerrar sesión no se guarda (MEJ-A8).
  let inFlight = new Map<string, Promise<Reading<unknown>>>();

  /** Una lectura del servidor por fecha local (ATL-A7). */
  async function daily<T>(
    key: string,
    isData: (data: unknown) => data is T,
    fetch: () => Promise<Reading<T>>,
    beforeWrite?: () => void,
  ): Promise<Reading<T>> {
    const value = read(key);
    const saved = isReading(value, isData) ? value : null;
    if (saved && isToday(saved.readAt)) return saved;

    const requests = inFlight;
    let request = requests.get(key) as Promise<Reading<T>> | undefined;
    if (!request) {
      request = fetch()
        .then((reading) => {
          if (requests === inFlight) {
            beforeWrite?.();
            write(key, reading);
          }
          return reading;
        })
        .finally(() => requests.delete(key));
      requests.set(key, request);
    }
    try {
      return await request;
    } catch (error) {
      // Sin señal o sin cupo vale la de otro día, con su fecha (ATL-A6, LEC-A1). Otro
      // error puede ser un permiso denegado: ahí no se muestra nada de los atletas.
      const unreachable = isAppError(error) && ['NETWORK', 'QUOTA'].includes(error.code);
      if (saved && unreachable) return saved;
      throw error;
    }
  }

  return {
    readSession() {
      // MEJ-A8: lo de una versión anterior no lo borraría nadie más.
      for (const prefix of OLD_PREFIXES) removeKeys(prefix);
      const value = read(SESSION_KEY);
      return isSession(value) ? value : null;
    },

    writeSession(session) {
      write(SESSION_KEY, session);
    },

    readAccess(uid) {
      const value = read(accessKey(uid));
      return isKnownAccess(value) ? value : null;
    },
    writeAccess(uid, access) {
      write(accessKey(uid), access);
    },

    readList,

    readCatalog() {
      const value = read(CATALOG_KEY);
      return isCatalogCopy(value) ? value : null;
    },
    writeCatalog(copy) {
      write(CATALOG_KEY, copy);
    },
    readHistory(uid, id) {
      const value = read(historyKey(uid, id));
      return isHistoryCopy(value) ? value : null;
    },
    writeHistory(uid, id, copy) {
      write(historyKey(uid, id), copy);
    },

    wrapExercises(uid, repo) {
      return {
        ...repo,
        watchList(onData, onError) {
          const cached = readList(uid);
          if (cached) onData(cached, { pending: false });
          return repo.watchList((items, meta) => {
            write(listKey(uid), items);
            onData(items, meta);
          }, onError);
        },
        watchDetail(id, onData, onError) {
          const cached = read(detailKey(uid, id));
          if (isDetail(cached)) onData(cached, { pending: false });
          return repo.watchDetail(
            id,
            (detail, meta) => {
              write(detailKey(uid, id), detail);
              onData(detail, meta);
            },
            onError,
          );
        },
      };
    },

    wrapAthletes(repo) {
      return {
        // La lista del día borra los atletas guardados antes: no se acumulan, y un admin
        // nunca recibe los que abrió otro.
        list: (adminUid) =>
          daily(
            athletesKey(adminUid),
            isOverview,
            () => repo.list(adminUid),
            () => removeKeys(ATHLETE_PREFIX),
          ),
        load: (uid) => daily(athleteKey(uid), isExerciseList, () => repo.load(uid)),
      };
    },

    clear() {
      inFlight = new Map();
      removeKeys(PREFIX);
    },
  };
}

/** `localStorage` si se puede usar; si no, `null` (la app anda igual, sin copia). */
export function browserStorage(): SnapshotStorage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** `Storage` en memoria, para tests. */
export function createMemoryStorage(): SnapshotStorage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    key: (index) => [...map.keys()][index] ?? null,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, String(value));
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}
