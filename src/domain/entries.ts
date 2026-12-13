import { AppError } from './errors';
import type { Current, EntryData, IsoDate, RmEntry } from './models';
import type { EntryInput, EntryInputData } from './schemas';

// Spec 004 tech §1.

const MSG_RM = 'Ingresá un número mayor a 0';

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

export type EntryFormValues = { rm: string; reps: string; date: IsoDate; comment: string };

/**
 * Texto numérico → número. Vacío → `null` (opcional); ilegible → `NaN`, que el
 * esquema rechaza con el mensaje del campo. Acepta coma decimal.
 */
function numberOrNaN(text: string): number | null {
  const trimmed = text.trim();
  return trimmed === '' ? null : Number(trimmed.replace(',', '.'));
}

/**
 * Formulario de registro → input del repositorio (004 tech §1). El modo
 * descarta el valor del otro campo, y en modo común el RM vacío viaja como
 * `NaN`: así el esquema informa todos los errores en una sola pasada, en vez
 * de esperar a `buildEntry`, que solo corre si el resto ya es válido.
 */
export function entryFormToInput(gimnastico: boolean, values: EntryFormValues): EntryInputData {
  const value = numberOrNaN(gimnastico ? values.reps : values.rm);
  return {
    rmKg: gimnastico ? null : (value ?? Number.NaN),
    reps: gimnastico ? value : null,
    date: values.date,
    comment: values.comment,
  };
}

/**
 * Registro guardado → texto del formulario de edición (REG-A12). Sin
 * `formatNumber`: con separador de miles, 1000 se leería «1.000» y volvería como 1.
 */
export function entryToFormValues(entry: EntryData): EntryFormValues {
  return {
    rm: entry.rmKg == null ? '' : String(entry.rmKg).replace('.', ','),
    reps: entry.reps == null ? '' : String(entry.reps),
    date: entry.date,
    comment: entry.comment ?? '',
  };
}
