import { AppError, isAppError } from '../../domain/errors';
import { errorCodeOf } from './authErrors';

// Errores de Firestore → AppError (000 tech §5). Sin red o con timeout es
// NETWORK; el resto (reglas, cuota, internos) es ERROR: nunca llega crudo a la UI.
const NETWORK_CODES = new Set(['unavailable', 'deadline-exceeded']);

export function mapFirestoreError(value: unknown): AppError {
  if (isAppError(value)) return value;
  const code = errorCodeOf(value);
  return new AppError(code && NETWORK_CODES.has(code) ? 'NETWORK' : 'ERROR');
}
