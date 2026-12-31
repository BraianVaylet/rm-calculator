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

/** El valor que cuenta en el modo actual: reps en gimnástico, kg si no (EJE-A16). */
export function entryValue(
  entry: Pick<EntryData, 'rmKg' | 'reps'>,
  gimnastico: boolean,
): number | null {
  return gimnastico ? entry.reps : entry.rmKg;
}

/**
 * Mejor marca de la historia en el modo actual (USO-A8); repetida, la primera vez que se
 * logró. `entries` en el orden de `sortEntries`.
 */
export function bestEntry(entries: readonly RmEntry[], gimnastico: boolean): RmEntry | null {
  let best: RmEntry | null = null;
  let top = Number.NEGATIVE_INFINITY;
  for (const entry of entries) {
    const value = entryValue(entry, gimnastico);
    // Van de la más nueva a la más vieja: a igual valor gana la que viene después.
    if (value != null && value >= top) {
      best = entry;
      top = value;
    }
  }
  return best;
}

/**
 * Diferencia de un registro con el anterior por fecha que tenga valor en el modo actual
 * (USO-A7, A9); `null` si no hay con qué comparar. `entries` en el orden de `sortEntries`.
 */
export function changeFromPrevious(
  entries: readonly RmEntry[],
  id: string,
  gimnastico: boolean,
): number | null {
  const index = entries.findIndex((entry) => entry.id === id);
  const entry = entries[index];
  if (!entry) return null;
  const value = entryValue(entry, gimnastico);
  const previous = entries
    .slice(index + 1)
    .map((older) => entryValue(older, gimnastico))
    .find((older) => older != null);
  if (value == null || previous == null) return null;
  return difference(value, previous);
}

export type NewRecord = { value: number /** Contra la mejor de las demás. */; gain: number | null };

/**
 * ¿El registro `id` es un récord para ofrecer compartirlo (COM-A5)? Tiene que ser el vigente y
 * superar a todos los demás, o ser el primero con valor. `entries` en el orden de `sortEntries`.
 */
export function newRecord(
  entries: readonly RmEntry[],
  id: string,
  gimnastico: boolean,
): NewRecord | null {
  const [current, ...others] = entries;
  if (current?.id !== id) return null;
  const value = entryValue(current, gimnastico);
  if (value == null) return null;
  const best = bestEntry(others, gimnastico);
  const top = best && entryValue(best, gimnastico);
  if (top == null) return { value, gain: null };
  return value > top ? { value, gain: difference(value, top) } : null;
}

/** 117,3 − 100 da 17,299999…: los kg llevan hasta dos decimales. */
function difference(a: number, b: number): number {
  return Math.round((a - b) * 100) / 100;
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
