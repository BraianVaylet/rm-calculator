import { AppError, type ErrorCode } from '../../domain/errors';
import { VALIDATION_MESSAGES } from '../../domain/schemas';

// Errores de Firebase Auth → catálogo de 000 tech §5. Ningún código ni mensaje
// de Firebase llega a la UI (CLAUDE.md, regla 10).

const BY_CODE: Readonly<Record<string, ErrorCode>> = {
  // Anti-enumeración: credencial inválida, contraseña mala y email inexistente
  // son el mismo error (001 tech §5).
  'auth/invalid-credential': 'BAD_CREDENTIALS',
  'auth/invalid-login-credentials': 'BAD_CREDENTIALS',
  'auth/wrong-password': 'BAD_CREDENTIALS',
  'auth/user-not-found': 'BAD_CREDENTIALS',
  'auth/email-already-in-use': 'EMAIL_TAKEN',
  'auth/account-exists-with-different-credential': 'USE_ORIGINAL_METHOD',
  'auth/credential-already-in-use': 'USE_ORIGINAL_METHOD',
  'auth/too-many-requests': 'RATE_LIMITED',
  'auth/network-request-failed': 'NETWORK',
  'auth/popup-closed-by-user': 'CANCELLED',
  'auth/cancelled-popup-request': 'CANCELLED',
  'auth/user-cancelled': 'CANCELLED',
  'auth/requires-recent-login': 'REAUTH_REQUIRED',
  'auth/user-token-expired': 'REAUTH_REQUIRED',
};

const FIELD_ERRORS: Readonly<Record<string, Record<string, string[]>>> = {
  'auth/weak-password': { password: [VALIDATION_MESSAGES.passwordLength] },
  'auth/invalid-email': { email: [VALIDATION_MESSAGES.email] },
};

export function errorCodeOf(value: unknown): string | null {
  if (typeof value !== 'object' || value === null || !('code' in value)) return null;
  return typeof value.code === 'string' ? value.code : null;
}

export function mapAuthError(value: unknown): AppError {
  if (value instanceof AppError) return value;
  const code = errorCodeOf(value);
  if (code == null) return new AppError('ERROR');
  const fields = FIELD_ERRORS[code];
  if (fields) return new AppError('VALIDATION', fields);
  return new AppError(BY_CODE[code] ?? 'ERROR');
}
