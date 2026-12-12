import { AppError } from '../domain/errors';
import type { AccountRepository, AuthService, ExercisesRepository } from './ports';
import type { Repositories } from './RepositoriesContext';

// PROVISORIO hasta DATA-3/DATA-4: implementaciones sin backend para que la app
// arranque con el router y las guardas. La sesión nunca se abre, así que los
// repositorios de datos no llegan a usarse; si se usaran, fallan con ERROR.
const unavailable = () => Promise.reject(new AppError('ERROR'));

const pendingAuth: AuthService = {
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

const pendingAccount: AccountRepository = {
  ensureSeeded: unavailable,
  getProfile: unavailable,
  deleteAllData: unavailable,
};

const failWatch = (onError: (error: AppError) => void) => {
  queueMicrotask(() => onError(new AppError('ERROR')));
  return () => {};
};

const pendingExercises: ExercisesRepository = {
  watchList: (_onData, onError) => failWatch(onError),
  watchDetail: (_id, _onData, onError) => failWatch(onError),
  create: unavailable,
  rename: unavailable,
  updateMeta: unavailable,
  remove: unavailable,
  addEntry: unavailable,
  updateEntry: unavailable,
  removeEntry: unavailable,
};

export const pendingRepositories: Repositories = {
  auth: pendingAuth,
  account: pendingAccount,
  exercises: () => pendingExercises,
};
