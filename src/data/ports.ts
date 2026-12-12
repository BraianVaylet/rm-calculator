// Contratos de la capa de datos (specs/000-fundaciones/tech.md §2). La UI
// depende solo de esto; los adaptadores de Firebase los implementan.
// Todos los errores que cruzan un puerto son AppError.
//
// UI-3 trae AuthService; AccountRepository, ExercisesRepository y WriteResult
// llegan con DATA-1.

export type AuthUser = {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string | null;
};

export type Unsubscribe = () => void;

export type RegisterWithEmailInput = { email: string; password: string; alias: string };

export interface AuthService {
  /** Llama con el usuario actual apenas se conoce y en cada cambio. */
  onChange(callback: (user: AuthUser | null) => void): Unsubscribe;
  registerWithEmail(input: RegisterWithEmailInput): Promise<AuthUser>;
  signInWithEmail(email: string, password: string): Promise<AuthUser>;
  /** null = la persona canceló o se inició un redirect (PWA instalada). */
  signInWithGoogle(): Promise<AuthUser | null>;
  /** Resuelve igual exista o no el email (sin enumeración de cuentas). */
  sendPasswordReset(email: string): Promise<void>;
  reauthenticate(password?: string): Promise<void>;
  /** Borra además los datos locales del dispositivo. */
  signOut(): Promise<void>;
  deleteAccount(): Promise<void>;
}
