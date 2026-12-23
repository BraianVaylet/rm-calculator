// Contratos de la capa de datos (specs/000-fundaciones/tech.md §2). La UI
// depende solo de esto; los adaptadores de Firebase los implementan.
// Todos los errores que cruzan un puerto son AppError.
//
// Offline-first (spec 006): una escritura resuelve su promesa apenas queda
// aplicada en el dispositivo; `synced` dice cuándo la confirmó el servidor.

import type { AccessStatus } from '../domain/access';
import type { AthleteExercise, AthletesOverview } from '../domain/athletes';
import type { AppError } from '../domain/errors';
import type { CatalogItem, ExerciseListItem, ExerciseSource, IsoDate } from '../domain/models';
import type {
  AccessInput,
  CatalogInput,
  CreateExerciseInput,
  EntryInputData,
  ExerciseMetaInput,
  SerieInput,
} from '../domain/schemas';
import type { RmWithSeries, Serie } from '../domain/series';

export type AuthUser = {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string | null;
  /** Con qué se reautentica (002 CTA-A6): Google si está vinculado, si no contraseña. */
  provider: AuthProvider;
};

export type AuthProvider = 'google' | 'password';

export type Unsubscribe = () => void;

export type RegisterWithEmailInput = { email: string; password: string; alias: string };

export interface AuthService {
  /** Llama con el usuario actual apenas se conoce y en cada cambio. */
  onChange(callback: (user: AuthUser | null) => void): Unsubscribe;
  registerWithEmail(input: RegisterWithEmailInput): Promise<AuthUser>;
  signInWithEmail(email: string, password: string): Promise<AuthUser>;
  /** null = la persona canceló o se inició un redirect (PWA instalada). */
  signInWithGoogle(): Promise<AuthUser | null>;
  /** Resultado de un redirect de Google al volver a la app; null si no hubo o se canceló. */
  completeGoogleRedirect(): Promise<AuthUser | null>;
  /** Resuelve igual exista o no el email (sin enumeración de cuentas). */
  sendPasswordReset(email: string): Promise<void>;
  reauthenticate(password?: string): Promise<void>;
  /** Borra además los datos locales del dispositivo. */
  signOut(): Promise<void>;
  deleteAccount(): Promise<void>;
}

// ─────────────────────────── Datos ───────────────────────────

/**
 * `value` está disponible apenas la escritura queda aplicada localmente, también
 * sin señal. `synced` resuelve cuando el servidor la confirma y rechaza con
 * AppError('SYNC_FAILED') si la rechaza.
 */
export type WriteResult<T = void> = { value: T; synced: Promise<void> };

/** Hay escrituras locales sin confirmar en lo observado. */
export type SnapshotMeta = { pending: boolean };

export type ErrorCallback = (error: AppError) => void;

/** `createdAt`: alta de la cuenta en ms; `null` si no se conoce (USO-A11). */
export type Profile = { alias: string; createdAt: number | null };

export interface AccountRepository {
  /** Precarga idempotente de la cuenta (003 tech §3). Requiere red. */
  ensureSeeded(uid: string, alias: string, today: IsoDate): Promise<'created' | 'existing'>;
  getProfile(uid: string): Promise<Profile | null>;
  /** Vale al instante, también sin señal. `value` es el alias como quedó guardado (ACC-A15). */
  updateAlias(uid: string, alias: string): Promise<WriteResult<string>>;
  deleteAllData(uid: string): Promise<void>;
  /**
   * ¿Es la cuenta del profe? (009 tech §2). Solo decide qué se muestra: lo que se
   * permite lo deciden las reglas. Sin señal o ante cualquier error → `false`.
   */
  isAdmin(uid: string): Promise<boolean>;
}

export type { AccessInput, AccessStatus };

/** El código vigente, como lo ve el profe. */
export type PublishedAccess = {
  code: string;
  /** Distinta en cada publicación, aunque el código se repita. */
  version: number;
  message: string | null;
  /** ms. */
  publishedAt: number;
};

/**
 * Código de acceso del box (016 tech §5). Todo va al servidor y sin señal rechaza con
 * `AppError('NETWORK')`: la caché respondería con un código viejo, y una escritura en cola
 * mostraría un acceso que todavía no existe.
 */
export interface AccessRepository {
  /** ¿Le falta el código vigente a esta cuenta? */
  status(uid: string): Promise<AccessStatus>;
  /** Carga el código. Si no es el vigente rechaza con `AppError('ACCESS_CODE')`. */
  redeem(uid: string, code: string): Promise<void>;
  /** El vigente, o `null` si no hay ninguno publicado. Solo el admin. */
  published(): Promise<PublishedAccess | null>;
  /** Publica uno nuevo, que vence al anterior para todos. Solo el admin. */
  publish(input: AccessInput): Promise<void>;
  /** Cuántas cuentas cargaron la versión `version`. Solo el admin. */
  enabledCount(version: number): Promise<number>;
}

export type { CatalogInput, CatalogItem };

/** Catálogo del profe (009 tech §2). Lo lee toda cuenta con sesión; escribe solo el admin. */
export interface CatalogRepository {
  /** Todos los ítems, también los borrados (`deleted: true`), ordenados por nombre. */
  watch(
    onData: (items: CatalogItem[], meta: SnapshotMeta) => void,
    onError: ErrorCallback,
  ): Unsubscribe;
  /** El id se genera en el cliente; sin lectura, funciona sin señal. */
  create(input: CatalogInput): Promise<WriteResult<string>>;
  update(id: string, input: Partial<CatalogInput>): Promise<WriteResult>;
  /** Borrado lógico: `deleted: true`. El documento sigue (CAT-A5, A14). */
  remove(id: string): Promise<WriteResult>;
  /** Precarga idempotente de los 11 de `DEFAULT_EXERCISES` con ids `slugify`. Requiere red. */
  ensureSeeded(): Promise<'created' | 'existing'>;
}

export type ExerciseDetail = {
  id: string;
  name: string;
  gimnastico: boolean;
  /** ms; una creación todavía sin confirmar cuenta como "ahora". */
  createdAt: number;
  observacion: string | null;
  /** Siempre `false` en los del catálogo. */
  dolor: boolean;
  /** Fecha desc, createdAt desc: el primero es el vigente. Vacío en uno del catálogo sin marcas. */
  entries: RmWithSeries[];
  source: ExerciseSource;
  /** Del catálogo, borrado por el profe, con marcas del atleta (CAT-A14). */
  orphaned: boolean;
};

export type { CreateExerciseInput, EntryInputData, ExerciseMetaInput, SerieInput };

/**
 * Ejercicios del usuario con sesión: los del catálogo del profe más los propios
 * (009 tech §2). La implementación se crea por uid.
 */
export interface ExercisesRepository {
  /** Catálogo + propios, ordenados por nombre (`mergeExercises`). */
  watchList(
    onData: (items: ExerciseListItem[], meta: SnapshotMeta) => void,
    onError: ErrorCallback,
  ): Unsubscribe;
  /** Emite `null` si el ejercicio no existe, se borró o es del catálogo borrado sin marcas. */
  watchDetail(
    id: string,
    onData: (detail: ExerciseDetail | null, meta: SnapshotMeta) => void,
    onError: ErrorCallback,
  ): Unsubscribe;
  /** El id se genera en el cliente: se puede navegar al detalle sin red. */
  create(input: CreateExerciseInput): Promise<WriteResult<string>>;
  /** En uno del catálogo rechaza con AppError('CATALOG_READ_ONLY') sin escribir. */
  rename(id: string, name: string): Promise<WriteResult>;
  /**
   * Cambiar el modo no reescribe registros ni `current`.
   * En uno del catálogo rechaza con AppError('CATALOG_READ_ONLY') sin escribir.
   */
  updateMeta(id: string, meta: ExerciseMetaInput): Promise<WriteResult>;
  /** En uno del catálogo borra las marcas y el vínculo del atleta, nunca el catálogo (CAT-A16). */
  remove(id: string): Promise<WriteResult>;
  /** En uno del catálogo, el primer registro crea el vínculo en el mismo lote (CAT-A9). */
  addEntry(id: string, input: EntryInputData): Promise<WriteResult<string>>;
  updateEntry(id: string, entryId: string, input: EntryInputData): Promise<WriteResult>;
  /**
   * En uno propio rechaza con AppError('LAST_ENTRY') sin escribir si es el único registro.
   * En uno del catálogo se puede: borra también el vínculo (CAT-A10).
   */
  removeEntry(id: string, entryId: string): Promise<WriteResult>;
  /**
   * Agrega una serie al RM y devuelve su id (spec 018). No mira el tope ni si es el RM
   * vigente: eso es de la pantalla, y el tope lo imponen también las reglas.
   */
  addSerie(id: string, entryId: string, input: SerieInput): Promise<WriteResult<string>>;
  /** Saca esa serie del RM. Si ya no está, no cambia nada. */
  removeSerie(id: string, entryId: string, serie: Serie): Promise<WriteResult>;
  /** Huérfano → propio con nombre, modo, observación y marcas (CAT-A15). Sin señal también. */
  keepOrphan(id: string): Promise<WriteResult>;
}

export type { AthleteExercise, AthletesOverview };

/** Una lectura del servidor y su instante (`Date.now()`): la «Última actualización» de ATL-A7. */
export type Reading<T> = { readonly data: T; readonly readAt: number };

/**
 * Estadísticas de los atletas para el profe (spec 012, MEJ-A10, A11, A13). Solo lee, con
 * una tanda de consultas por pedido; las reglas niegan todo a quien no es admin. La app usa
 * la versión de `LocalSnapshot.wrapAthletes`, que lee una vez por día (ATL-A7).
 */
export interface AthletesRepository {
  /**
   * Atletas activos sin `adminUid`, por alias, y las marcas vigentes por ejercicio del
   * catálogo (LEC-A3). No lee registros (MEJ-A13). Lee del servidor: sin señal rechaza con
   * `AppError('NETWORK')` en lugar de servir la caché (ATL-A6).
   */
  list(adminUid: string): Promise<Reading<AthletesOverview>>;
  /**
   * Ejercicios con marca del atleta `uid`, con sus registros. Lee del servidor: sin señal
   * rechaza con `AppError('NETWORK')` en lugar de servir la caché (ATL-A6).
   */
  load(uid: string): Promise<Reading<AthleteExercise[]>>;
}
