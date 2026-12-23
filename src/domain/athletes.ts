// Spec 012, MEJ-A10 y MEJ-A13: los atletas activos que ve el profe en «Estadísticas».
// Pura: el adaptador trae los documentos tal cual y acá se unen. La lista no lee
// registros; los del atleta elegido se piden aparte.
import { progressPoints } from './chart';
import { sortEntries } from './entries';
import { matchesQuery, sortByName } from './exercises';
import { STALE_MARK_DAYS } from './limits';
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
  /** La del código de acceso publicado; `null` si no hay ninguno (spec 016). */
  accessVersion: number | null;
  profiles: readonly { uid: string; alias: string; accessVersion: number | null }[];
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

/** Con un código publicado, solo cuenta quien cargó el vigente (ACC-A13). */
function isEnabled(sources: ActiveAthleteSources, accessVersion: number | null | undefined) {
  return sources.accessVersion === null || accessVersion === sources.accessVersion;
}

/**
 * Las marcas vigentes que cuentan: en el modo de su ejercicio (kg en común, reps en
 * gimnástico), de quien tiene acceso y sin las del admin. `item` es el del catálogo, si no es un ejercicio propio.
 */
function currentMarks(sources: ActiveAthleteSources) {
  const catalog = new Map(sources.catalog.map((item) => [item.id, item]));
  const profiles = new Map(sources.profiles.map((p) => [p.uid, p]));
  return sources.exercises.flatMap(({ uid, id, source, gimnastico: own, current }) => {
    if (uid === sources.adminUid || !current) return [];
    const profile = profiles.get(uid);
    if (!isEnabled(sources, profile?.accessVersion)) return [];
    const item = source === 'catalog' ? catalog.get(id) : undefined;
    const gimnastico = source === 'catalog' ? item?.gimnastico : own;
    if (gimnastico == null) return [];
    const value = gimnastico ? current.reps : current.rmKg;
    if (value == null) return [];
    return [{ uid, alias: profile?.alias || NO_ALIAS, item, value, date: current.date }];
  });
}

/**
 * Lista de «Atletas» sin leer registros (MEJ-A13). Activo = algún ejercicio cuya marca
 * vigente está en su modo. Por alias, sin el admin.
 */
export function listActiveAthletes(sources: ActiveAthleteSources): AthleteSummary[] {
  const active = new Map<string, AthleteSummary>();
  for (const { uid, alias, date } of currentMarks(sources)) {
    const previous = active.get(uid);
    active.set(uid, {
      uid,
      alias,
      lastMarkDate: previous && previous.lastMarkDate > date ? previous.lastMarkDate : date,
      exerciseCount: (previous?.exerciseCount ?? 0) + 1,
    });
  }
  const athletes = [...active.values()];
  return sortByName(athletes.map((a) => ({ ...a, name: a.alias }))).map(
    ({ name: _name, ...athlete }) => athlete,
  );
}

export type AthleteMark = {
  uid: string;
  alias: string;
  /** kg en los comunes, reps en los gimnásticos. */
  value: number;
  date: IsoDate;
};

/** Un ejercicio del catálogo y quiénes tienen marca vigente en él (LEC-A3, A4). */
export type ExerciseMarks = {
  id: string;
  name: string;
  gimnastico: boolean;
  /** De mayor a menor valor y, a igual valor, por alias. Nunca vacía. */
  marks: AthleteMark[];
};

/**
 * «Por ejercicio», con los mismos documentos que la lista de atletas (LEC-A6). Por nombre,
 * sin los ejercicios propios de cada atleta ni los que borró el profe.
 */
export function summarizeByExercise(sources: ActiveAthleteSources): ExerciseMarks[] {
  const byExercise = new Map<string, ExerciseMarks>();
  for (const { item, ...mark } of currentMarks(sources)) {
    if (!item || item.deleted) continue;
    const { id, name, gimnastico } = item;
    const exercise = byExercise.get(id) ?? { id, name, gimnastico, marks: [] };
    exercise.marks.push(mark);
    byExercise.set(id, exercise);
  }
  for (const { marks } of byExercise.values()) {
    marks.sort((a, b) => b.value - a.value || byAlias(a, b));
  }
  return sortByName([...byExercise.values()]);
}

/** Más de 90 días entre la marca y `today`, la fecha local de quien mira (LEC-A4). */
export function isStaleMark(date: IsoDate, today: IsoDate): boolean {
  return (Date.parse(today) - Date.parse(date)) / 86_400_000 > STALE_MARK_DAYS;
}

/** Lo que muestra «Atletas» con una sola lectura del día (ATL-A7, LEC-A6). */
export type AthletesOverview = {
  athletes: AthleteSummary[];
  exercises: ExerciseMarks[];
  access: AccessMembers | null;
  counts: AthleteCounts;
};

/** Todas las cuentas menos la del admin, tengan marcas o no (ATL-A8). */
export type AthleteCounts = {
  /** Cargaron el código vigente, o no hay ninguno publicado. */
  active: number;
  inactive: number;
};

function countAthletes(sources: ActiveAthleteSources): AthleteCounts {
  const athletes = sources.profiles.filter(({ uid }) => uid !== sources.adminUid);
  const active = athletes.filter((a) => isEnabled(sources, a.accessVersion)).length;
  return { active, inactive: athletes.length - active };
}

/** Quién cargó el código publicado, también sin marcas (ACC-A12). Por alias, sin el admin. */
export type AccessMembers = {
  version: number;
  members: { uid: string; alias: string; enabled: boolean }[];
};

function listMembers(sources: ActiveAthleteSources): AccessMembers | null {
  if (sources.accessVersion === null) return null;
  const members = sources.profiles
    .filter(({ uid }) => uid !== sources.adminUid)
    .map(({ uid, alias, accessVersion }) => ({
      uid,
      alias: alias || NO_ALIAS,
      enabled: isEnabled(sources, accessVersion),
    }))
    .sort(byAlias);
  return { version: sources.accessVersion, members };
}

export function summarizeAthletes(sources: ActiveAthleteSources): AthletesOverview {
  return {
    athletes: listActiveAthletes(sources),
    exercises: summarizeByExercise(sources),
    access: listMembers(sources),
    counts: countAthletes(sources),
  };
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
