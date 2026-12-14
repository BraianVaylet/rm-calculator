import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { AuthUser, Profile } from '../data/ports';
import { useRepositories } from '../data/RepositoriesContext';
import { aliasFromProfile } from '../domain/alias';
import { type AppError, toAppError } from '../domain/errors';
import { todayLocal } from '../domain/format';

/**
 * `isAdmin` solo decide qué se muestra (009 tech §2): lo que se permite lo deciden
 * las reglas. Mientras no se sabe, o sin señal, es `false`; `roleKnown` dice si ya
 * se sabe, para la pantalla que no puede decidir con el `false` provisorio.
 */
export type SessionUser = AuthUser & { alias: string; isAdmin: boolean; roleKnown: boolean };

export type Session =
  | { status: 'loading'; user: null }
  | { status: 'signedOut'; user: null }
  | { status: 'signedIn'; user: SessionUser };

export type AuthFlow = {
  /** Vuelve a resolver el alias (tras una precarga). Con `user`, resuelve ese usuario. */
  refresh(user?: AuthUser): Promise<void>;
  /** Error de la vuelta del redirect de Google, para el banner de Login y Registro. */
  redirectError: AppError | null;
  clearRedirectError(): void;
  /** Alias tipeado en el registro: lo usa la precarga si hay que completarla después. */
  rememberAlias(alias: string): void;
};

/**
 * Cuánto se espera el perfil antes de entrar con el alias provisorio. Con señal
 * mala `getProfile` puede tardar segundos; la app no se queda en el spinner.
 */
export const PROFILE_TIMEOUT_MS = 1500;

const SessionContext = createContext<Session | null>(null);
const AuthFlowContext = createContext<AuthFlow | null>(null);

const TIMED_OUT = Symbol('timeout');

/** `read: false` = no se pudo leer (sin red); `profile: null` con `read` = no existe. */
type ProfileLookup = { read: boolean; profile: Profile | null };

function withAlias(user: AuthUser, profile: Profile | null, role: AdminLookup): SessionUser {
  return {
    ...user,
    alias: profile?.alias ?? aliasFromProfile(user.displayName, user.email),
    isAdmin: role.known ?? false,
    roleKnown: role.known !== null,
  };
}

/** Lo que se sabe del rol en este login: se pregunta una vez por uid (009 tech §2). */
type AdminLookup = { uid: string; known: boolean | null; ready: Promise<boolean> };

// Una sola suscripción a AuthService para toda la app (001 tech §2).
export function SessionProvider({ children }: { children: ReactNode }) {
  const { auth, account, catalog } = useRepositories();
  const [session, setSession] = useState<Session>({ status: 'loading', user: null });
  const [redirectError, setRedirectError] = useState<AppError | null>(null);
  const sequence = useRef(0);
  const currentUser = useRef<AuthUser | null>(null);
  const rememberedAlias = useRef<string | null>(null);
  const admin = useRef<AdminLookup | null>(null);

  /**
   * Pregunta el rol una vez por login. Si es el profe, completa la precarga del
   * catálogo (CAT-A2); si falla (sin señal), se reintenta en el próximo login.
   */
  const lookupAdmin = useCallback(
    (uid: string): AdminLookup => {
      if (admin.current?.uid === uid) return admin.current;
      const lookup: AdminLookup = { uid, known: null, ready: Promise.resolve(false) };
      lookup.ready = account
        .isAdmin(uid)
        .catch(() => false)
        .then((isAdmin) => {
          lookup.known = isAdmin;
          if (isAdmin) catalog.ensureSeeded().catch(() => {});
          return isAdmin;
        });
      admin.current = lookup;
      return lookup;
    },
    [account, catalog],
  );

  const resolve = useCallback(
    async (user: AuthUser | null, { heal = true } = {}): Promise<void> => {
      const id = ++sequence.current;
      const isCurrent = () => id === sequence.current;
      currentUser.current = user;
      if (!user) {
        admin.current = null;
        setSession({ status: 'signedOut', user: null });
        return;
      }
      const role = lookupAdmin(user.uid);
      // Si el rol llega después de entrar, la sesión se corrige sin esperar al perfil.
      void role.ready.then((isAdmin) => {
        if (!isCurrent()) return;
        setSession((prev) =>
          prev.status === 'signedIn' && !prev.user.roleKnown
            ? { status: 'signedIn', user: { ...prev.user, isAdmin, roleKnown: true } }
            : prev,
        );
      });
      const lookup: Promise<ProfileLookup> = account.getProfile(user.uid).then(
        (profile) => ({ read: true, profile }),
        () => ({ read: false, profile: null }),
      );
      let timer: ReturnType<typeof setTimeout> | undefined;
      const timeout = new Promise<typeof TIMED_OUT>((r) => {
        timer = setTimeout(() => r(TIMED_OUT), PROFILE_TIMEOUT_MS);
      });
      const first = await Promise.race([lookup, timeout]);
      clearTimeout(timer);
      if (!isCurrent()) return;
      if (first === TIMED_OUT) {
        setSession({ status: 'signedIn', user: withAlias(user, null, role) });
      }
      const result = first === TIMED_OUT ? await lookup : first;
      if (!isCurrent()) return;
      if (result.profile || first !== TIMED_OUT) {
        setSession({ status: 'signedIn', user: withAlias(user, result.profile, role) });
      }
      // Revisión final FE-1 (I1): la cuenta existe en Auth pero sin perfil (la
      // precarga falló con señal mala). Se completa en segundo plano, una vez por
      // resolución, con el alias tipeado si lo hay.
      if (heal && result.read && !result.profile) {
        const alias = rememberedAlias.current ?? aliasFromProfile(user.displayName, user.email);
        account
          .ensureSeeded(user.uid, alias, todayLocal())
          .then(() => (isCurrent() ? resolve(user, { heal: false }) : undefined))
          .catch(() => {});
      }
    },
    [account, lookupAdmin],
  );

  useEffect(() => auth.onChange((user) => void resolve(user)), [auth, resolve]);

  // La vuelta de un redirect de Google se procesa al arrancar (001 tech §4). Sin
  // guarda de desmontaje: el resultado lo consume la primera llamada (StrictMode
  // monta dos veces en desarrollo) y descartarlo perdería el error o la precarga.
  useEffect(() => {
    // Solo los rechazos del redirect van al banner; una precarga fallida la
    // completa la sesión (ver resolve).
    auth.completeGoogleRedirect().then(
      async (user) => {
        if (!user) return;
        await account
          .ensureSeeded(user.uid, aliasFromProfile(user.displayName, user.email), todayLocal())
          .then(() => resolve(user))
          .catch(() => {});
      },
      (error: unknown) => {
        const appError = toAppError(error);
        if (appError.code !== 'CANCELLED') setRedirectError(appError);
      },
    );
  }, [auth, account, resolve]);

  const rememberAlias = useCallback((alias: string) => {
    rememberedAlias.current = alias;
  }, []);

  const flow = useMemo<AuthFlow>(
    () => ({
      refresh: (user) => resolve(user ?? currentUser.current),
      redirectError,
      clearRedirectError: () => setRedirectError(null),
      rememberAlias,
    }),
    [resolve, redirectError, rememberAlias],
  );

  return (
    <SessionContext value={session}>
      <AuthFlowContext value={flow}>{children}</AuthFlowContext>
    </SessionContext>
  );
}

export function useSession(): Session {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession necesita un SessionProvider arriba');
  return value;
}

export function useAuthFlow(): AuthFlow {
  const value = useContext(AuthFlowContext);
  if (!value) throw new Error('useAuthFlow necesita un SessionProvider arriba');
  return value;
}
