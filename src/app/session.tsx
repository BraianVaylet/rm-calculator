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
import type { SessionSnapshot } from '../data/localSnapshot';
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
export type SessionUser = AuthUser & {
  alias: string;
  isAdmin: boolean;
  roleKnown: boolean;
  /** Alta de la cuenta en ms, para el tag «Nuevo» (USO-A11); `null` si no se conoce. */
  accountCreatedAt: number | null;
};

export type Session =
  | { status: 'loading'; user: null }
  /** `onPurpose`: la cerró la persona; el próximo ingreso va al inicio (USO-A15). */
  | { status: 'signedOut'; user: null; onPurpose: boolean }
  | { status: 'signedIn'; user: SessionUser };

export type AuthFlow = {
  /** Vuelve a resolver el alias (tras una precarga). Con `user`, resuelve ese usuario. */
  refresh(user?: AuthUser): Promise<void>;
  /** Error de la vuelta del redirect de Google, para el banner de Login y Registro. */
  redirectError: AppError | null;
  clearRedirectError(): void;
  /** Alias tipeado en el registro: lo usa la precarga si hay que completarla después. */
  rememberAlias(alias: string): void;
  /** Cambia el alias de la cuenta. Se ve al instante, también sin señal (ACC-A15). */
  updateAlias(alias: string): Promise<void>;
  /**
   * Corre `work`, que termina la sesión a pedido de la persona (cerrar o eliminar la
   * cuenta), y la marca `onPurpose`. Si `work` falla, no queda marcada.
   */
  endSession(work: () => Promise<void>): Promise<void>;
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

/**
 * `saved` es la copia local de la misma cuenta (MEJ-A7): mientras el perfil o el
 * rol no llegan, manda lo que se sabía en el arranque anterior y no el provisorio.
 */
function withAlias(
  user: AuthUser,
  profile: Profile | null,
  role: AdminLookup,
  saved: SessionSnapshot | null,
): SessionUser {
  return {
    ...user,
    alias: profile?.alias ?? saved?.alias ?? aliasFromProfile(user.displayName, user.email),
    isAdmin: role.known ?? saved?.isAdmin ?? false,
    roleKnown: role.known !== null || saved !== null,
    accountCreatedAt: profile?.createdAt ?? saved?.accountCreatedAt ?? null,
  };
}

function toSnapshot(user: SessionUser): SessionSnapshot {
  const { uid, email, emailVerified, displayName, provider, alias, isAdmin, accountCreatedAt } =
    user;
  return { uid, email, emailVerified, displayName, provider, alias, isAdmin, accountCreatedAt };
}

/** Lo que se sabe del rol en este login: se pregunta una vez por uid (009 tech §2). */
type AdminLookup = { uid: string; known: boolean | null; ready: Promise<boolean> };

// Una sola suscripción a AuthService para toda la app (001 tech §2).
export function SessionProvider({ children }: { children: ReactNode }) {
  const { auth, account, catalog, snapshot } = useRepositories();
  // MEJ-A7: con la copia de un arranque anterior se entra sin esperar a Auth, que
  // valida la cuenta contra la red antes de emitir. Si después dice otra cosa, se corrige.
  const saved = useRef<SessionSnapshot | null | undefined>(undefined);
  if (saved.current === undefined) saved.current = snapshot.readSession();
  const [session, setSession] = useState<Session>(() =>
    saved.current
      ? { status: 'signedIn', user: { ...saved.current, roleKnown: true } }
      : { status: 'loading', user: null },
  );
  const [redirectError, setRedirectError] = useState<AppError | null>(null);
  const sequence = useRef(0);
  const currentUser = useRef<AuthUser | null>(null);
  const rememberedAlias = useRef<string | null>(null);
  const admin = useRef<AdminLookup | null>(null);
  const leaving = useRef(false);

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
      const onPurpose = leaving.current;
      if (!user) {
        leaving.current = false;
        admin.current = null;
        // MEJ-A8: sin sesión no queda nada de la cuenta en el dispositivo.
        saved.current = null;
        snapshot.clear();
        setSession({ status: 'signedOut', user: null, onPurpose });
        return;
      }
      if (saved.current && saved.current.uid !== user.uid) {
        // MEJ-A8: otra cuenta. La copia ajena se borra antes de mostrar nada.
        saved.current = null;
        snapshot.clear();
        setSession({ status: 'loading', user: null });
      }
      const fallback = saved.current ?? null;
      const role = lookupAdmin(user.uid);
      // Si el rol llega después de entrar, la sesión se corrige sin esperar al perfil;
      // también si difiere del de la copia local (le sacaron o le dieron el rol).
      void role.ready.then((isAdmin) => {
        if (!isCurrent()) return;
        setSession((prev) =>
          prev.status === 'signedIn' &&
          prev.user.uid === user.uid &&
          (!prev.user.roleKnown || prev.user.isAdmin !== isAdmin)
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
        setSession({ status: 'signedIn', user: withAlias(user, null, role, fallback) });
      }
      const result = first === TIMED_OUT ? await lookup : first;
      if (!isCurrent()) return;
      if (result.profile || first !== TIMED_OUT) {
        setSession({ status: 'signedIn', user: withAlias(user, result.profile, role, fallback) });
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
    [account, lookupAdmin, snapshot],
  );

  useEffect(() => auth.onChange((user) => void resolve(user)), [auth, resolve]);

  // MEJ-A7: con el rol conocido, la sesión queda guardada para el próximo arranque.
  useEffect(() => {
    if (session.status !== 'signedIn' || !session.user.roleKnown) return;
    const next = toSnapshot(session.user);
    saved.current = next;
    snapshot.writeSession(next);
  }, [session, snapshot]);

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

  const updateAlias = useCallback(
    async (typed: string) => {
      // Al abrir con la copia local, Auth todavía no emitió a nadie.
      const uid = currentUser.current?.uid ?? saved.current?.uid;
      if (!uid) return;
      const { value: alias } = await account.updateAlias(uid, typed);
      setSession((prev) =>
        prev.status === 'signedIn' && prev.user.uid === uid
          ? { status: 'signedIn', user: { ...prev.user, alias } }
          : prev,
      );
    },
    [account],
  );

  const endSession = useCallback(async (work: () => Promise<void>) => {
    leaving.current = true;
    try {
      await work();
    } catch (error) {
      leaving.current = false;
      throw error;
    }
  }, []);

  const flow = useMemo<AuthFlow>(
    () => ({
      refresh: (user) => resolve(user ?? currentUser.current),
      redirectError,
      clearRedirectError: () => setRedirectError(null),
      rememberAlias,
      updateAlias,
      endSession,
    }),
    [resolve, redirectError, rememberAlias, updateAlias, endSession],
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
