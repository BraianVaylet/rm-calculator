// Contratos de la capa de datos (specs/000-fundaciones/tech.md §2). La UI
// depende solo de esto; los adaptadores de Firebase los implementan.
// Todos los errores que cruzan un puerto son AppError.
//
// Offline-first (spec 006): una escritura resuelve su promesa apenas queda
// aplicada en el dispositivo; `synced` dice cuándo la confirmó el servidor.

import type { AppError } from '../domain/errors';
import type { CatalogItem, ExerciseListItem, IsoDate, RmEntry } from '../domain/models';
import type {
  CatalogInput,
  CreateExerciseInput,
  EntryInputData,
  ExerciseMetaInput,
} from '../domain/schemas';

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

export type Profile = { alias: string };

export interface AccountRepository {
  /** Precarga idempotente de la cuenta (003 tech §3). Requiere red. */
  ensureSeeded(uid: string, alias: string, today: IsoDate): Promise<'created' | 'existing'>;
  getProfile(uid: string): Promise<Profile | null>;
  deleteAllData(uid: string): Promise<void>;
  /**
   * ¿Es la cuenta del profe? (009 tech §2). Solo decide qué se muestra: lo que se
   * permite lo deciden las reglas. Sin señal o ante cualquier error → `false`.
   */
  isAdmin(uid: string): Promise<boolean>;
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
  dolor: boolean;
  /** Fecha desc, createdAt desc: el primero es el vigente. */
  entries: RmEntry[];
};

export type { CreateExerciseInput, EntryInputData, ExerciseMetaInput };

/** Ejercicios del usuario con sesión: la implementación se crea por uid. */
export interface ExercisesRepository {
  /** Ordenados por nombre (sortByName). */
  watchList(
    onData: (items: ExerciseListItem[], meta: SnapshotMeta) => void,
    onError: ErrorCallback,
  ): Unsubscribe;
  /** Emite `null` si el ejercicio no existe (o se borró). */
  watchDetail(
    id: string,
    onData: (detail: ExerciseDetail | null, meta: SnapshotMeta) => void,
    onError: ErrorCallback,
  ): Unsubscribe;
  /** El id se genera en el cliente: se puede navegar al detalle sin red. */
  create(input: CreateExerciseInput): Promise<WriteResult<string>>;
  rename(id: string, name: string): Promise<WriteResult>;
  /** Cambiar el modo no reescribe registros ni `current`. */
  updateMeta(id: string, meta: ExerciseMetaInput): Promise<WriteResult>;
  remove(id: string): Promise<WriteResult>;
  addEntry(id: string, input: EntryInputData): Promise<WriteResult<string>>;
  updateEntry(id: string, entryId: string, input: EntryInputData): Promise<WriteResult>;
  /** Rechaza con AppError('LAST_ENTRY') sin escribir si es el único registro. */
  removeEntry(id: string, entryId: string): Promise<WriteResult>;
}
