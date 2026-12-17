// Spec 012, MEJ-A10: los atletas activos que ve el profe en «Estadísticas».
// Pura: el adaptador trae los documentos tal cual y acá se unen.
import { progressPoints } from './chart';
import { sortEntries } from './entries';
import { sortByName } from './exercises';
import type { CatalogItem, ExerciseSource, IsoDate, RmEntry } from './models';

export type AthleteSources = {
  /** El profe ve sus marcas en «Mías»: no se lista como atleta. */
  adminUid: string;
  profiles: readonly { uid: string; alias: string }[];
  /** Un vínculo (`catalog`) no tiene nombre ni modo propios: salen del catálogo. */
  exercises: readonly {
    uid: string;
    id: string;
    source: ExerciseSource;
    name: string | null;
    gimnastico: boolean | null;
  }[];
  entries: readonly (RmEntry & { uid: string; exerciseId: string })[];
  catalog: readonly CatalogItem[];
};

export type AthleteExercise = {
  id: string;
  name: string;
  gimnastico: boolean;
  /** Fecha desc, createdAt desc (004), como `ExerciseDetail.entries`. */
  entries: RmEntry[];
  /** Marca vigente en el modo actual: kg en los comunes, reps en los gimnásticos. */
  current: { value: number; date: IsoDate };
};

export type Athlete = { uid: string; alias: string; exercises: AthleteExercise[] };

const NO_ALIAS = 'Sin alias';

/**
 * Atleta activo = al menos un ejercicio con una marca en su modo (respuesta del autor,
 * 2026-12-17: sin importar la fecha). Atletas por alias y ejercicios por nombre.
 */
export function buildAthletes(sources: AthleteSources): Athlete[] {
  const catalog = new Map(sources.catalog.map((item) => [item.id, item]));
  const aliases = new Map(sources.profiles.map((p) => [p.uid, p.alias]));
  const entriesOf = new Map<string, RmEntry[]>();
  for (const { uid, exerciseId, ...entry } of sources.entries) {
    const key = `${uid}/${exerciseId}`;
    entriesOf.set(key, [...(entriesOf.get(key) ?? []), entry]);
  }

  const byUid = new Map<string, AthleteExercise[]>();
  for (const exercise of sources.exercises) {
    if (exercise.uid === sources.adminUid) continue;
    const item = exercise.source === 'catalog' ? catalog.get(exercise.id) : undefined;
    const name = exercise.source === 'catalog' ? item?.name : exercise.name;
    const gimnastico = exercise.source === 'catalog' ? item?.gimnastico : exercise.gimnastico;
    // Un vínculo sin ítem en el catálogo no tiene nombre que mostrar.
    if (name == null || gimnastico == null) continue;
    const entries = entriesOf.get(`${exercise.uid}/${exercise.id}`) ?? [];
    const last = progressPoints(entries, gimnastico).at(-1);
    if (!last) continue;
    byUid.set(exercise.uid, [
      ...(byUid.get(exercise.uid) ?? []),
      {
        id: exercise.id,
        name,
        gimnastico,
        entries: sortEntries(entries),
        current: { value: last.value, date: last.date },
      },
    ]);
  }

  const athletes = [...byUid].map(([uid, exercises]) => ({
    uid,
    alias: aliases.get(uid) ?? NO_ALIAS,
    exercises: sortByName(exercises),
  }));
  return sortByName(athletes.map((a) => ({ ...a, name: a.alias }))).map(
    ({ name: _name, ...athlete }) => athlete,
  );
}
