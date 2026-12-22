import { AppError, type ErrorCode, isAppError } from '../../domain/errors';
import { errorCodeOf } from './authErrors';

// Errores de Firestore → AppError (000 tech §5). El resto (reglas, internos) es ERROR:
// nunca llega crudo a la UI.
//
// Con el cupo diario agotado (LEC-A1), el SDK solo devuelve `resource-exhausted` en las
// transacciones, como la precarga de la cuenta. En las consultas corta la conexión y sigue
// como sin señal: responde con la caché, o con `unavailable` si se pidió el servidor. Las
// escrituras quedan en cola y se reintentan.
const CODES: Readonly<Record<string, ErrorCode>> = {
  unavailable: 'NETWORK',
  'deadline-exceeded': 'NETWORK',
  'resource-exhausted': 'QUOTA',
};

export function mapFirestoreError(value: unknown): AppError {
  if (isAppError(value)) return value;
  const code = errorCodeOf(value);
  return new AppError((code && CODES[code]) || 'ERROR');
}
