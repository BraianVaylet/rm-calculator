import { AppError } from './errors';
import { parseDecimal } from './format';
import type { Current, EntryData, IsoDate, RmEntry } from './models';
import type { EntryInput } from './schemas';

// Spec 004 tech §1.

const MSG_RM = 'Ingresá un número mayor a 0';
const MSG_REPS = 'Ingresá un número entero mayor a 0';

/** Fecha descendente; a igual fecha, el último cargado primero. Devuelve una lista nueva. */
export function sortEntries<T extends Pick<RmEntry, 'date' | 'createdAt'>>(
  entries: readonly T[],
): T[] {
  return [...entries].sort((a, b) =>
    a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1,
  );
}

export function pickCurrent(entries: readonly RmEntry[]): Current | null {
  const [first] = sortEntries(entries);
  return first ? { rmKg: first.rmKg, reps: first.reps, date: first.date } : null;
}

/** El modo decide qué se guarda: kg en común (obligatorio), reps en gimnástico (opcional). */
export function buildEntry(gimnastico: boolean, input: EntryInput): EntryData {
  const comment = input.comment ? input.comment : null;
  if (gimnastico) return { rmKg: null, reps: input.reps ?? null, date: input.date, comment };
  if (input.rmKg == null) throw new AppError('VALIDATION', { rmKg: [MSG_RM] });
  return { rmKg: input.rmKg, reps: null, date: input.date, comment };
}

export function canRemoveEntry(count: number): boolean {
  return count > 1;
}

export function parseRm(text: string): number | null {
  const value = parseDecimal(text);
  return value != null && value > 0 ? value : null;
}

export function parseReps(text: string): number | null {
  const trimmed = text.trim();
  if (trimmed === '') return null;
  const value = Number(trimmed);
  return Number.isInteger(value) && value > 0 ? value : null;
}

export type EntryFormValues = { rm: string; reps: string; date: IsoDate; comment: string };
export type EntryPayload = { rmKg?: number; reps?: number; date: IsoDate; comment?: string };

/** Texto del formulario → payload para el repositorio. Errores como `VALIDATION` por campo. */
export function buildEntryPayload(gimnastico: boolean, values: EntryFormValues): EntryPayload {
  const comment = values.comment.trim();
  const base: EntryPayload = comment ? { date: values.date, comment } : { date: values.date };

  if (gimnastico) {
    if (values.reps.trim() === '') return base;
    const reps = parseReps(values.reps);
    if (reps == null) throw new AppError('VALIDATION', { reps: [MSG_REPS] });
    return { ...base, reps };
  }

  const rmKg = parseRm(values.rm);
  if (rmKg == null) throw new AppError('VALIDATION', { rmKg: [MSG_RM] });
  return { ...base, rmKg };
}
