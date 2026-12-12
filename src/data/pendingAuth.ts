import { AppError } from '../domain/errors';
import type { AuthService } from './ports';

// PROVISORIO hasta DATA-3: AuthService sin backend, siempre sin sesión, para
// que la app arranque con el router y las guardas. Se reemplaza por el
// adaptador de Firebase; no tiene cuentas ni guarda nada.
const unavailable = () => Promise.reject(new AppError('ERROR'));

export const pendingAuth: AuthService = {
  onChange(callback) {
    callback(null);
    return () => {};
  },
  registerWithEmail: unavailable,
  signInWithEmail: unavailable,
  signInWithGoogle: unavailable,
  sendPasswordReset: unavailable,
  reauthenticate: unavailable,
  signOut: () => Promise.resolve(),
  deleteAccount: unavailable,
};
