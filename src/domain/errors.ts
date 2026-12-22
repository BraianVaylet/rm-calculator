import type { $ZodError } from 'zod/v4/core';

// Catálogo de 000 tech §5. Todo error que cruza un puerto es un AppError;
// los adaptadores mapean los errores de la plataforma a estos códigos.
export const ERROR_MESSAGES = {
  VALIDATION: 'Revisá los datos ingresados.',
  EMAIL_TAKEN: 'Ya existe una cuenta con ese email.',
  BAD_CREDENTIALS: 'Email o contraseña incorrectos.',
  NETWORK: 'Necesitás conexión para esto. Revisá tu señal y probá de nuevo.',
  CANCELLED: 'Se canceló el inicio de sesión.',
  RATE_LIMITED: 'Demasiados intentos. Esperá unos minutos.',
  QUOTA:
    'La app llegó al límite de uso de hoy. Lo que registres queda guardado en el celular y se sincroniza después.',
  REAUTH_REQUIRED: 'Por seguridad, volvé a identificarte para continuar.',
  USE_ORIGINAL_METHOD:
    'Ya tenés una cuenta con ese email. Entrá con el método que usaste al registrarte.',
  LAST_ENTRY:
    'Es el único registro del ejercicio. Si querés sacarlo, eliminá el ejercicio completo.',
  SYNC_FAILED: 'No pudimos guardar un cambio. Revisá los datos y probá de nuevo.',
  CATALOG_READ_ONLY: 'Este ejercicio lo carga el profe: solo podés registrar tus marcas.',
  ERROR: 'Ocurrió un error inesperado.',
} as const;

export type ErrorCode = keyof typeof ERROR_MESSAGES;
export type FieldErrors = Record<string, string[]>;

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly fields: FieldErrors | undefined;

  constructor(code: ErrorCode, fields?: FieldErrors) {
    super(ERROR_MESSAGES[code]);
    this.name = 'AppError';
    this.code = code;
    this.fields =
      code === 'EMAIL_TAKEN' ? { email: [ERROR_MESSAGES.EMAIL_TAKEN], ...fields } : fields;
  }
}

export function isAppError(value: unknown): value is AppError {
  return value instanceof AppError;
}

export function fromZodError(error: $ZodError): AppError {
  const fields: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.map(String).join('.') || '_';
    fields[key] = [...(fields[key] ?? []), issue.message];
  }
  return new AppError('VALIDATION', fields);
}

/** Cualquier valor lanzado → AppError. Lo desconocido nunca llega crudo a la UI (FUN-A10). */
export function toAppError(value: unknown): AppError {
  return isAppError(value) ? value : new AppError('ERROR');
}
