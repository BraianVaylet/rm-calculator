import { sortEntries } from '../../domain/entries';
import { toListItem } from '../../domain/exercises';
import type { Current, EntryData, ExerciseListItem, RmEntry } from '../../domain/models';
import type { ExerciseDetail } from '../ports';

// Documentos de Firestore → modelos del dominio (000 tech §3). Sin imports de
// firebase; la forma de cada documento la garantizan las reglas (R4, R5). Los
// createdAt llegan ya resueltos a ms (ver pendingClock.ts).

/** Timestamp de Firestore; null mientras el del servidor no llegó. */
export type TimestampLike = { toMillis(): number } | null;

export type ExerciseDoc = {
  name: string;
  gimnastico: boolean;
  observacion: string | null;
  dolor: boolean;
  current: Current | null;
  createdAt: TimestampLike;
  updatedAt: TimestampLike;
};

export type EntryDoc = EntryData & { createdAt: TimestampLike };

export function toExerciseListItem(id: string, data: ExerciseDoc): ExerciseListItem {
  return toListItem({
    id,
    name: data.name,
    gimnastico: data.gimnastico,
    observacion: data.observacion,
    dolor: data.dolor,
    current: data.current,
  });
}

export function toEntry(id: string, data: EntryData, createdAt: number): RmEntry {
  return {
    id,
    rmKg: data.rmKg,
    reps: data.reps,
    date: data.date,
    comment: data.comment,
    createdAt,
  };
}

export function toDetail(
  id: string,
  data: ExerciseDoc,
  entries: readonly RmEntry[],
  createdAt: number,
): ExerciseDetail {
  return {
    id,
    name: data.name,
    gimnastico: data.gimnastico,
    createdAt,
    observacion: data.observacion,
    dolor: data.dolor,
    entries: sortEntries(entries),
  };
}
