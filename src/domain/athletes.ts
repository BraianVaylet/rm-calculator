// Spec 012, MEJ-A10 y MEJ-A13: los atletas activos que ve el profe en «Estadísticas».
// Pura: el adaptador trae los documentos tal cual y acá se unen. La lista no lee
// registros; los del atleta elegido se piden aparte.
import { progressPoints } from './chart';
import { sortEntries } from './entries';
import { matchesQuery, sortByName } from './exercises';
import type { CatalogItem, Current, ExerciseSource, IsoDate, RmEntry } from './models';

export type AthleteExercise = {
  id: string;
  name: string;
  gimnastico: boolean;
  /** Fecha desc, createdAt desc (004), como `ExerciseDetail.entries`. */
  entries: RmEntry[];
  /** Marca vigente en el modo actual: kg en los comunes, reps en los gimnásticos. */
  current: { value: number; date: IsoDate };
};

const NO_ALIAS = 'Sin alias';

export type AthleteSummary = {
  uid: string;
  alias: string;
  /** Fecha más nueva entre las marcas vigentes en su modo (ATL-A1). */
  lastMarkDate: IsoDate;
  /** Ejercicios con marca vigente en su modo (ATL-A1). */
  exerciseCount: number;
};

export type ActiveAthleteSources = {
  adminUid: string;
  profiles: readonly { uid: string; alias: string }[];
  /** Sin registros: alcanza con la marca vigente que guarda cada ejercicio (MEJ-A13). */
  exercises: readonly {
    uid: string;
    id: string;
    source: ExerciseSource;
    gimnastico: boolean | null;
    current: Current | null;
  }[];
  catalog: readonly CatalogItem[];
};

/**
 * Lista de «Atletas» sin leer registros (MEJ-A13). Activo = algún ejercicio cuya marca
 * vigente está en su modo: kg en común, reps en gimnástico. Por alias, sin el admin.
 */
export function listActiveAthletes(sources: ActiveAthleteSources): AthleteSummary[] {
  const catalog = new Map(sources.catalog.map((item) => [item.id, item]));
  const aliases = new Map(sources.profiles.map((p) => [p.uid, p.alias]));
  const active = new Map<string, { lastMarkDate: IsoDate; exerciseCount: number }>();
  for (const exercise of sources.exercises) {
    if (exercise.uid === sources.adminUid || !exercise.current) continue;
    const gimnastico =
      exercise.source === 'catalog' ? catalog.get(exercise.id)?.gimnastico : exercise.gimnastico;
    if (gimnastico == null) continue;
    const { rmKg, reps } = exercise.current;
    if ((gimnastico ? reps : rmKg) == null) continue;
    const previous = active.get(exercise.uid);
    active.set(exercise.uid, {
      lastMarkDate:
        previous && previous.lastMarkDate > exercise.current.date
          ? previous.lastMarkDate
          : exercise.current.date,
      exerciseCount: (previous?.exerciseCount ?? 0) + 1,
    });
  }
  const athletes = [...active].map(([uid, summary]) => ({
    uid,
    alias: aliases.get(uid) ?? NO_ALIAS,
    ...summary,
  }));
  return sortByName(athletes.map((a) => ({ ...a, name: a.alias }))).map(
    ({ name: _name, ...athlete }) => athlete,
  );
}

/** Búsqueda por parte del alias, sin acentos ni mayúsculas (ATL-A2). Vacía → todos. */
export function filterAthletes<T extends { alias: string }>(
  items: readonly T[],
  query: string,
): T[] {
  return items.filter((item) => matchesQuery(item.alias, query));
}

export type AthleteSort = 'recent' | 'name';

/** Opciones del `Segmented` de orden, en este orden (ATL-A3). */
export const ATHLETE_SORTS: readonly { value: AthleteSort; label: string }[] = [
  { value: 'recent', label: 'Recientes' },
  { value: 'name', label: 'A–Z' },
];

/** El orden por defecto es «recent» ante un valor ausente o desconocido. */
export function parseAthleteSort(value: string | null): AthleteSort {
  return value === 'name' ? 'name' : 'recent';
}

const byAlias = (a: { alias: string }, b: { alias: string }) =>
  a.alias.localeCompare(b.alias, 'es');

/** «recent»: última marca desc y, a igual fecha, por alias. Devuelve una lista nueva (ATL-A3). */
export function sortAthletes<T extends { alias: string; lastMarkDate: IsoDate }>(
  items: readonly T[],
  sort: AthleteSort,
): T[] {
  const sorted = [...items];
  if (sort === 'name') return sorted.sort(byAlias);
  return sorted.sort((a, b) => b.lastMarkDate.localeCompare(a.lastMarkDate) || byAlias(a, b));
}

export type AthleteExerciseSources = {
  /** Los ejercicios de un solo atleta. */
  exercises: readonly {
    id: string;
    source: ExerciseSource;
    name: string | null;
    gimnastico: boolean | null;
  }[];
  entries: readonly (RmEntry & { exerciseId: string })[];
  catalog: readonly CatalogItem[];
};

/** Ejercicios con marca en su modo de un atleta, por nombre (MEJ-A10). */
export function buildAthleteExercises(sources: AthleteExerciseSources): AthleteExercise[] {
  const catalog = new Map(sources.catalog.map((item) => [item.id, item]));
  const entriesOf = new Map<string, RmEntry[]>();
  for (const { exerciseId, ...entry } of sources.entries) {
    entriesOf.set(exerciseId, [...(entriesOf.get(exerciseId) ?? []), entry]);
  }
  const result: AthleteExercise[] = [];
  for (const exercise of sources.exercises) {
    const item = exercise.source === 'catalog' ? catalog.get(exercise.id) : undefined;
    const name = exercise.source === 'catalog' ? item?.name : exercise.name;
    const gimnastico = exercise.source === 'catalog' ? item?.gimnastico : exercise.gimnastico;
    // Un vínculo sin ítem en el catálogo no tiene nombre que mostrar.
    if (name == null || gimnastico == null) continue;
    const entries = entriesOf.get(exercise.id) ?? [];
    const last = progressPoints(entries, gimnastico).at(-1);
    if (!last) continue;
    result.push({
      id: exercise.id,
      name,
      gimnastico,
      entries: sortEntries(entries),
      current: { value: last.value, date: last.date },
    });
  }
  return sortByName(result);
}
