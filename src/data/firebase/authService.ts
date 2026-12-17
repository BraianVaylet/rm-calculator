import {
  type Auth,
  browserPopupRedirectResolver,
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  signOut as firebaseSignOut,
  GoogleAuthProvider,
  getRedirectResult,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  type User,
  updateProfile,
} from 'firebase/auth';
import { AppError } from '../../domain/errors';
import type { AuthService, AuthUser } from '../ports';
import { errorCodeOf, mapAuthError } from './authErrors';

// AuthService sobre Firebase Auth (DATA-4, 001 tech §3–§5). Todo error sale
// como AppError vía mapAuthError.

export type AuthServiceDeps = {
  auth: Auth;
  /** Cierra Firestore y borra su caché en IndexedDB (logout y baja). */
  clearLocalData: () => Promise<void>;
  /** La app corre instalada (display-mode standalone): Google va por redirect. */
  isStandalone: () => boolean;
  /**
   * Marca de "esta pestaña salió a Google por redirect" (MEJ-A6). Sin ella no se
   * llama a `getRedirectResult`, que carga el iframe de Google en cada arranque.
   */
  redirectMark?: RedirectMark;
};

export type RedirectMark = { mark(): void; consume(): boolean };

const REDIRECT_KEY = 'rmdq-google-redirect';

/** En la app: sessionStorage, que sobrevive al ida y vuelta a Google en la misma pestaña. */
export const sessionRedirectMark: RedirectMark = {
  mark() {
    try {
      sessionStorage.setItem(REDIRECT_KEY, '1');
    } catch {
      // Sin almacenamiento: a la vuelta no se busca el resultado y se entra de nuevo.
    }
  },
  consume() {
    try {
      const started = sessionStorage.getItem(REDIRECT_KEY) === '1';
      sessionStorage.removeItem(REDIRECT_KEY);
      return started;
    } catch {
      return false;
    }
  },
};

const CANCEL_CODES = new Set([
  'auth/popup-closed-by-user',
  'auth/cancelled-popup-request',
  'auth/user-cancelled',
]);

/** 001 tech §4: redirect si la app está instalada o el navegador bloqueó el popup. */
export function chooseGoogleFlow(o: { standalone: boolean; popupBlocked: boolean }) {
  return o.standalone || o.popupBlocked ? 'redirect' : 'popup';
}

const normalizeEmail = (email: string) => email.trim().toLowerCase();

function toAuthUser(user: User): AuthUser {
  return {
    uid: user.uid,
    email: user.email,
    emailVerified: user.emailVerified,
    displayName: user.displayName,
    provider: user.providerData.some((p) => p.providerId === 'google.com') ? 'google' : 'password',
  };
}

async function mapped<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    throw mapAuthError(error);
  }
}

export function createAuthService({
  auth,
  clearLocalData,
  isStandalone,
  redirectMark = sessionRedirectMark,
}: AuthServiceDeps): AuthService {
  const currentUser = (): User => {
    const user = auth.currentUser;
    if (!user) throw new AppError('ERROR');
    return user;
  };

  const redirectToGoogle = async (): Promise<null> => {
    // La marca va antes: signInWithRedirect saca a la persona de la app.
    redirectMark.mark();
    await mapped(() =>
      signInWithRedirect(auth, new GoogleAuthProvider(), browserPopupRedirectResolver),
    );
    return null;
  };

  return {
    onChange(callback) {
      return onAuthStateChanged(auth, (user) => callback(user ? toAuthUser(user) : null));
    },

    async registerWithEmail({ email, password, alias }) {
      const { user } = await mapped(() =>
        createUserWithEmailAndPassword(auth, normalizeEmail(email), password),
      );
      // Fallos no bloqueantes (001 tech §3.4): la cuenta ya existe. El alias en
      // Auth es el respaldo de la precarga si esta falla (revisión final FE-1, I1).
      await Promise.all([
        updateProfile(user, { displayName: alias }).catch(() => {}),
        sendEmailVerification(user).catch(() => {}),
      ]);
      return { ...toAuthUser(user), displayName: alias };
    },

    async signInWithEmail(email, password) {
      const { user } = await mapped(() =>
        signInWithEmailAndPassword(auth, normalizeEmail(email), password),
      );
      return toAuthUser(user);
    },

    async signInWithGoogle() {
      if (chooseGoogleFlow({ standalone: isStandalone(), popupBlocked: false }) === 'redirect') {
        return redirectToGoogle();
      }
      try {
        const { user } = await signInWithPopup(
          auth,
          new GoogleAuthProvider(),
          browserPopupRedirectResolver,
        );
        return toAuthUser(user);
      } catch (error) {
        const code = errorCodeOf(error);
        if (code === 'auth/popup-blocked') return redirectToGoogle();
        if (code && CANCEL_CODES.has(code)) return null;
        throw mapAuthError(error);
      }
    },

    async completeGoogleRedirect() {
      // MEJ-A6: solo si esta pestaña salió a Google; si no, ni se carga el iframe.
      if (!redirectMark.consume()) return null;
      try {
        const result = await getRedirectResult(auth, browserPopupRedirectResolver);
        return result ? toAuthUser(result.user) : null;
      } catch (error) {
        const code = errorCodeOf(error);
        if (code && CANCEL_CODES.has(code)) return null;
        throw mapAuthError(error);
      }
    },

    async sendPasswordReset(email) {
      try {
        await sendPasswordResetEmail(auth, normalizeEmail(email));
      } catch (error) {
        // Anti-enumeración (001 tech §5): "no existe" resuelve igual que "enviado".
        if (errorCodeOf(error) === 'auth/user-not-found') return;
        throw mapAuthError(error);
      }
    },

    async reauthenticate(password) {
      const user = currentUser();
      await mapped(async () => {
        if (password === undefined) {
          await reauthenticateWithPopup(
            user,
            new GoogleAuthProvider(),
            browserPopupRedirectResolver,
          );
        } else {
          await reauthenticateWithCredential(
            user,
            EmailAuthProvider.credential(user.email ?? '', password),
          );
        }
      });
    },

    async signOut() {
      try {
        await mapped(() => firebaseSignOut(auth));
      } finally {
        // Aunque falle el cierre remoto, los datos del usuario no quedan en el dispositivo.
        await clearLocalData();
      }
    },

    async deleteAccount() {
      const user = currentUser();
      await mapped(() => deleteUser(user));
      await clearLocalData();
    },
  };
}
