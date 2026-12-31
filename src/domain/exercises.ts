import type { CatalogLink, DatedCatalogItem, Exercise, ExerciseListItem, IsoDate } from './models';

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
  return items.filter((item) => matchesQuery(item.name, query));
}

/** ¿El texto contiene la búsqueda, sin distinguir acentos ni mayúsculas? Una búsqueda vacía coincide con todo. */
export function matchesQuery(text: string, query: string): boolean {
  const q = normalize(query);
  return !q || normalize(text).includes(q);
}

export const SORT_OPTIONS = ['name', 'load', 'updated', 'unmarked'] as const;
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

/** Tiene marca en su modo actual (EJE-A16): la que muestra ExerciseRow. */
export function hasShownMark(item: SortableItem): boolean {
  return shownMark(item) !== null;
}

/** Grupos de la Home (USO-A10): con marca y sin marca, cada uno en el orden recibido. */
export function splitByMark<T extends SortableItem>(
  items: readonly T[],
): { marked: T[]; unmarked: T[] } {
  return {
    marked: items.filter(hasShownMark),
    unmarked: items.filter((item) => !hasShownMark(item)),
  };
}

/**
 * Tag «Nuevo» (USO-A11): del catálogo, sin marca del atleta y dado de alta después que su
 * cuenta. Cuenta cualquier marca, también la de otro modo. Sin alguna de las fechas, no.
 */
export function isNew(
  item: Pick<ExerciseListItem, 'source' | 'orphaned' | 'currentRm' | 'currentReps' | 'addedAt'>,
  accountCreatedAt: number | null,
): boolean {
  if (item.source !== 'catalog' || item.orphaned) return false;
  if (item.currentRm || item.currentReps) return false;
  return item.addedAt != null && accountCreatedAt != null && item.addedAt > accountCreatedAt;
}

/**
 * Orden de la Home (003 tech, filtro y orden). Carga: kg desc, después gimnásticos por reps desc, sin marca al
 * final. Actualización: fecha de la marca vigente desc, sin marca al final. Sin marca: esos
 * primero y después el resto (COM-A18). Empates por nombre.
 */
export function sortExercises<T extends SortableItem>(
  items: readonly T[],
  option: SortOption,
): T[] {
  const sorted = sortByName(items);
  if (option === 'name') return sorted;
  if (option === 'unmarked') {
    const { marked, unmarked } = splitByMark(sorted);
    return [...unmarked, ...marked];
  }
  const keyed = sorted.map((item) => ({ item, mark: shownMark(item) }));
  // `sort` es estable: lo que empata queda en el orden por nombre de arriba.
  keyed.sort((a, b) => {
    if (!a.mark || !b.mark) return Number(!a.mark) - Number(!b.mark);
    if (option === 'updated') return b.mark.date.localeCompare(a.mark.date);
    return a.mark.group - b.mark.group || b.mark.value - a.mark.value;
  });
  return keyed.map(({ item }) => item);
}

export function toListItem(
  exercise: Exercise,
  origin: Pick<ExerciseListItem, 'source' | 'orphaned' | 'addedAt'> = {
    source: 'own',
    orphaned: false,
    addedAt: null,
  },
): ExerciseListItem {
  const { current, ...rest } = exercise;
  return {
    ...rest,
    currentRm: current?.rmKg != null ? { rmKg: current.rmKg, date: current.date } : null,
    currentReps: current?.reps != null ? { reps: current.reps, date: current.date } : null,
    ...origin,
  };
}

/**
 * Lista de la Home: catálogo del profe + vínculos y propios del atleta (009 tech §3).
 * Un ejercicio del catálogo borrado sigue solo si el atleta tiene marcas (huérfano,
 * CAT-A14); un vínculo sin documento del catálogo se omite. Ordenada por nombre.
 */
export function mergeExercises(
  catalog: readonly DatedCatalogItem[],
  own: readonly Exercise[],
  links: readonly CatalogLink[],
): ExerciseListItem[] {
  const linkById = new Map(links.map((link) => [link.id, link]));
  const fromCatalog = catalog.flatMap((item) => {
    const link = linkById.get(item.id);
    if (item.deleted && !link) return [];
    const exercise: Exercise = {
      id: item.id,
      name: item.name,
      gimnastico: item.gimnastico,
      observacion: item.observacion,
      dolor: false,
      current: link?.current ?? null,
    };
    return [
      toListItem(exercise, { source: 'catalog', orphaned: item.deleted, addedAt: item.createdAt }),
    ];
  });
  return sortByName([...fromCatalog, ...own.map((e) => toListItem(e))]);
}
