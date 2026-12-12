import { AppError } from '../domain/errors';
import type { ExercisesRepository } from './ports';

// PROVISORIO hasta DATA-6: repositorio de ejercicios sin backend. Sesión
// (DATA-4) y cuenta (DATA-5) ya son reales; toda operación de ejercicios falla
// con ERROR hasta que esté el adaptador.
const unavailable = () => Promise.reject(new AppError('ERROR'));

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
