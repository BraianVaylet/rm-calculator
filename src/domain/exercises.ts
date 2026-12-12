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

const TECHNIQUE_IMAGES: Readonly<Record<string, string>> = {
  'back sq': 'back-sq',
  'front sq': 'front-sq-clean',
  clean: 'front-sq-clean',
  snatch: 'snatch',
  'split jerk': 'split-jerk',
  dl: 'dl',
  'push press': 'push-press',
  'press militar': 'press-militar',
  'floor press': 'floor-press',
  'hip thrust': 'hip-thrust',
  thruster: 'thruster',
};

/** Asset de técnica para un ejercicio precargado (por nombre, sin mayúsculas ni espacios en los extremos). */
export function techniqueImageFor(name: string): string | null {
  const key = name.trim().toLowerCase();
  // hasOwn: sin esto, 'constructor' o 'toString' encontrarían algo en el prototipo.
  return Object.hasOwn(TECHNIQUE_IMAGES, key) ? (TECHNIQUE_IMAGES[key] ?? null) : null;
}

export function toListItem(exercise: Exercise): ExerciseListItem {
  const { current, ...rest } = exercise;
  return {
    ...rest,
    currentRm: current?.rmKg != null ? { rmKg: current.rmKg, date: current.date } : null,
    currentReps: current?.reps != null ? { reps: current.reps, date: current.date } : null,
  };
}
