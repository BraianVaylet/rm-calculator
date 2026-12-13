import type { EntryData, Exercise, ExerciseListItem, IsoDate } from './models';

// Spec 003 tech §1, §2 y §5.

export const DEFAULT_EXERCISES = Object.freeze([
  'Back SQ',
  'Front SQ',
  'Snatch',
  'Clean',
  'Split Jerk',
  'DL',
  'Push Press',
  'Press Militar',
  'Floor Press',
  'Hip Thrust',
  'Thruster',
] as const);

export const DEFAULT_RM_KG = 20;

export function defaultSeed(today: IsoDate): { name: string; entry: EntryData }[] {
  return DEFAULT_EXERCISES.map((name) => ({
    name,
    entry: { rmKg: DEFAULT_RM_KG, reps: null, date: today, comment: null },
  }));
}

const byName = new Intl.Collator('es', { sensitivity: 'base' });

/** Orden alfabético sin distinguir mayúsculas ni acentos. Devuelve una lista nueva. */
export function sortByName<T extends { name: string }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => byName.compare(a.name, b.name));
}

/** Para comparar nombres: sin diacríticos (la ñ queda n), minúsculas y sin espacios en los extremos. */
function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

/**
 * Id determinista de un ejercicio del catálogo precargado (009 tech §3): minúsculas, sin
 * acentos, y cualquier tramo que no sea letra o número pasa a un guion.
 */
export function slugify(name: string): string {
  return normalize(name)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Búsqueda de la Home por parte del nombre (003 tech, filtro y orden). Vacía → la lista entera. */
export function filterByQuery<T extends { name: string }>(items: readonly T[], query: string): T[] {
  const q = normalize(query);
  return q ? items.filter((item) => normalize(item.name).includes(q)) : [...items];
}

export const SORT_OPTIONS = ['name', 'load', 'updated'] as const;
export type SortOption = (typeof SORT_OPTIONS)[number];
export const DEFAULT_SORT: SortOption = 'name';

/** Preferencia guardada (`bv-sort`); cualquier otro valor vuelve a nombre. */
export function parseSortOption(value: string | null): SortOption {
  return SORT_OPTIONS.find((option) => option === value) ?? DEFAULT_SORT;
}

type SortableItem = Pick<ExerciseListItem, 'name' | 'gimnastico' | 'currentRm' | 'currentReps'>;

/** La marca que muestra la fila (ExerciseRow): reps si es gimnástico, kg si no. */
function shownMark(item: SortableItem): { value: number; date: IsoDate; group: 0 | 1 } | null {
  if (item.gimnastico)
    return (
      item.currentReps && { value: item.currentReps.reps, date: item.currentReps.date, group: 1 }
    );
  return item.currentRm && { value: item.currentRm.rmKg, date: item.currentRm.date, group: 0 };
}

/**
 * Orden de la Home (003 tech, filtro y orden). Carga: kg desc, después gimnásticos por reps desc, sin marca al
 * final. Actualización: fecha de la marca vigente desc, sin marca al final. Empates por nombre.
 */
export function sortExercises<T extends SortableItem>(
  items: readonly T[],
  option: SortOption,
): T[] {
  const sorted = sortByName(items);
  if (option === 'name') return sorted;
  const keyed = sorted.map((item) => ({ item, mark: shownMark(item) }));
  // `sort` es estable: lo que empata queda en el orden por nombre de arriba.
  keyed.sort((a, b) => {
    if (!a.mark || !b.mark) return Number(!a.mark) - Number(!b.mark);
    if (option === 'updated') return b.mark.date.localeCompare(a.mark.date);
    return a.mark.group - b.mark.group || b.mark.value - a.mark.value;
  });
  return keyed.map(({ item }) => item);
}

export function toListItem(exercise: Exercise): ExerciseListItem {
  const { current, ...rest } = exercise;
  return {
    ...rest,
    currentRm: current?.rmKg != null ? { rmKg: current.rmKg, date: current.date } : null,
    currentReps: current?.reps != null ? { reps: current.reps, date: current.date } : null,
  };
}
