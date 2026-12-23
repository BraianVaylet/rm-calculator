// Fuente única de límites (000 tech §4). La usan los esquemas del cliente
// y las tablas de tests de firestore.rules (máximo pasa, máximo + 1 falla).
export const LIMITS = {
  alias: { min: 2, max: 40 },
  password: { min: 8, max: 128 },
  exerciseName: { min: 1, max: 60 },
  comment: { max: 300 },
  observacion: { max: 500 },
  rmKg: { max: 1000 },
  reps: { min: 1, max: 1000 },
  customPct: { max: 200 },
  estimateReps: { min: 1, max: 20 },
  accessCode: { min: 6, max: 20 },
  accessMessage: { max: 300 },
  /** Por RM, y hasta cuántas repeticiones una serie sirve para avisar que el RM subió (018). */
  series: { perRm: 20, estimateReps: 10 },
} as const;

/** Cada cuántos días se vuelve a leer el catálogo completo en cada dispositivo (LEC-A7). */
export const FULL_CATALOG_READ_DAYS = 30;

/** Desde cuántos días una marca se señala como vieja en «Por ejercicio» (LEC-A4). */
export const STALE_MARK_DAYS = 90;

/**
 * Cuánto tiene que superar al RM el estimado de una serie para avisar (018 tech §3): el paso del
 * redondeo «Aproximado», menos no cambia lo que se carga en la barra.
 */
export const MIN_ESTIMATE_RISE_KG = 0.5;

/** Letras (con o sin acento), números, espacio, punto, guion y guion bajo. */
export const ALIAS_PATTERN = /^[\p{L}\p{N} ._-]+$/u;

/** Código de acceso ya normalizado (spec 016). El largo lo fijan los límites. */
export const ACCESS_CODE_PATTERN = /^[A-Z0-9]+$/;

export const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** `YYYY-MM-DD` con formato exacto y fecha que existe en el calendario. */
export function isExistingIsoDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number) as [number, number, number];
  // Date.UTC normaliza desbordes (31 de abril → 1 de mayo): si vuelve distinto, no existe.
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}
