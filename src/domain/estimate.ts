// Spec 010 tech §1: estimación de RM con la fórmula de Brzycki.
import { fromZodError } from './errors';
import { formatNumber, parseDecimal } from './format';
import { LIMITS } from './limits';
import { estimateInputSchema } from './schemas';

/** `kg / (1,0278 − 0,0278 × reps)`. Valida antes de dividir: con reps en 1–20
 * el denominador es ≥ 0,4718, así que nunca divide por ≤ 0. Se arma en
 * diezmilésimos enteros para que 1 repetición dé exactamente el mismo peso. */
export function estimateRm(kg: number, reps: number): number {
  const parsed = estimateInputSchema.safeParse({ kg, reps });
  if (!parsed.success) throw fromZodError(parsed.error);
  return kg / ((10278 - 278 * reps) / 10000);
}

export interface EstimateState {
  kg: number | null;
  reps: number | null;
  errors: { kg?: string; reps?: string };
  /** RM estimado redondeado a 2 decimales; `null` si falta un dato o es inválido. */
  result: number | null;
  canSave: boolean;
}

type Field = keyof typeof estimateInputSchema.shape;

/** Valida un campo con el esquema: vacío no es error, inválido sí (EST-A3). */
function readField(field: Field, text: string, parse: (text: string) => number | null) {
  if (text.trim() === '') return { value: null };
  const parsed = estimateInputSchema.shape[field].safeParse(parse(text));
  return parsed.success
    ? { value: parsed.data }
    : { value: null, error: parsed.error.issues[0]?.message };
}

/** Entero estricto: solo dígitos, sin signo, coma ni exponente. */
function parseInteger(text: string): number | null {
  const trimmed = text.trim();
  return /^\d+$/.test(trimmed) ? Number(trimmed) : null;
}

export function estimateState(kgText: string, repsText: string): EstimateState {
  const kg = readField('kg', kgText, parseDecimal);
  const reps = readField('reps', repsText, parseInteger);
  const errors: EstimateState['errors'] = {};
  if (kg.error) errors.kg = kg.error;
  if (reps.error) errors.reps = reps.error;
  const result =
    kg.value !== null && reps.value !== null
      ? Math.round(estimateRm(kg.value, reps.value) * 100) / 100
      : null;
  return {
    kg: kg.value,
    reps: reps.value,
    errors,
    result,
    canSave: result !== null && result <= LIMITS.rmKg.max,
  };
}

/** Comentario que precarga "Guardar como RM" (EST-A5); con kg ≤ 1000 y reps ≤ 20 entra en 300. */
export function estimateComment(kg: number, reps: number): string {
  return `Estimado con ${formatNumber(kg)} kg × ${reps} reps`;
}
