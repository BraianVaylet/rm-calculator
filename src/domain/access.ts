import { LIMITS } from './limits';

// Código de acceso del box (spec 016): lo publica el profe y cada atleta lo carga una vez.
// Acá se decide qué se muestra; lo que se permite lo deciden las Security Rules.

/** Lo que se sabe del acceso de una cuenta después de consultar al servidor. */
export type AccessStatus =
  /** El profe no publicó ningún código: entra cualquier cuenta. */
  | { state: 'open' }
  /** Cargó el código vigente. */
  | { state: 'granted' }
  /** Le falta el vigente. `message` es el comentario del profe. */
  | { state: 'required'; message: string | null };

/** Lo que ve la app: `checking` es solo mientras no se sabe nada de esta cuenta. */
export type Access =
  | { state: 'checking' }
  | { state: 'allowed' }
  | { state: 'required'; message: string | null };

/** 31 caracteres: sin 0 y O, ni 1, I y L, que se confunden al leerlos de una pizarra. */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** Primer byte que se descarta: con el resto de la división, algunos saldrían más seguido. */
const BYTE_LIMIT = 256 - (256 % ALPHABET.length);

/** Código al azar para proponerle al profe (ACC-A11). */
export function generateAccessCode(
  random: (bytes: Uint8Array<ArrayBuffer>) => Uint8Array = (bytes) => crypto.getRandomValues(bytes),
): string {
  let code = '';
  while (code.length < LIMITS.accessCode.min) {
    for (const byte of random(new Uint8Array(LIMITS.accessCode.min))) {
      if (byte < BYTE_LIMIT && code.length < LIMITS.accessCode.min) {
        code += ALPHABET[byte % ALPHABET.length];
      }
    }
  }
  return code;
}

/** Lo que se escribe a mano: vale en minúsculas y con espacios (ACC-A4). */
export function normalizeAccessCode(typed: string): string {
  return typed.replace(/\s+/g, '').toUpperCase();
}

/** `accessVersion` es la del último código que cargó la cuenta; `null` si nunca cargó uno. */
export function accessStatus(
  published: { version: number; message: string | null } | null,
  accessVersion: number | null,
): AccessStatus {
  if (!published) return { state: 'open' };
  if (published.version === accessVersion) return { state: 'granted' };
  return { state: 'required', message: published.message };
}

/**
 * Acceso después de una revisión. `check` es `null` si no se pudo hacer (sin señal): vale lo
 * último que se supo, y si no se sabía nada se entra (ACC-A6).
 */
export function nextAccess(
  check: AccessStatus | null,
  last: Access,
): Exclude<Access, { state: 'checking' }> {
  if (check) return check.state === 'required' ? check : { state: 'allowed' };
  return last.state === 'checking' ? { state: 'allowed' } : last;
}
