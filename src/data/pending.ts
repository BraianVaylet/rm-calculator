import { AppError } from '../domain/errors';
import type { AccountRepository, ExercisesRepository } from './ports';

// PROVISORIO hasta DATA-5 (cuenta) y DATA-6 (ejercicios): repositorios sin
// backend. La sesión ya es real (DATA-4); cualquier operación de datos falla
// con ERROR hasta que estén los adaptadores.
const unavailable = () => Promise.reject(new AppError('ERROR'));

export const pendingAccount: AccountRepository = {
  ensureSeeded: unavailable,
  getProfile: unavailable,
  deleteAllData: unavailable,
};

const failWatch = (onError: (error: AppError) => void) => {
  queueMicrotask(() => onError(new AppError('ERROR')));
  return () => {};
};

export const pendingExercises: ExercisesRepository = {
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
