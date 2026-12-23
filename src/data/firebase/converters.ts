import { sortEntries } from '../../domain/entries';
import type { CatalogItem, Current, EntryData } from '../../domain/models';
import type { RmWithSeries, Serie } from '../../domain/series';
import type { ExerciseDetail } from '../ports';

// Documentos de Firestore → modelos del dominio (000 tech §3). Sin imports de
// firebase; la forma de cada documento la garantizan las reglas (R4, R5). Los
// createdAt llegan ya resueltos a ms (ver pendingClock.ts).

/** Timestamp de Firestore; null mientras el del servidor no llegó. */
export type TimestampLike = { toMillis(): number } | null;

/** `users/{uid}/exercises/{id}` propio (`source: 'own'`, R4'). */
export type ExerciseDoc = {
  source: 'own';
  name: string;
  gimnastico: boolean;
  observacion: string | null;
  dolor: boolean;
  current: Current | null;
  createdAt: TimestampLike;
  updatedAt: TimestampLike;
};

/** `users/{uid}/exercises/{id}` vínculo al catálogo: mismo id, solo el vigente (R4'). */
export type LinkDoc = {
  source: 'catalog';
  current: Current | null;
  createdAt: TimestampLike;
  updatedAt: TimestampLike;
};

/** `catalog/{id}` (R7). */
export type CatalogDoc = Omit<CatalogItem, 'id'> & {
  createdAt: TimestampLike;
  updatedAt: TimestampLike;
};

/** `series` no existe hasta que se agrega la primera (018 tech §1). */
export type EntryDoc = EntryData & { createdAt: TimestampLike; series?: Serie[] };

export function toEntry(
  id: string,
  data: EntryData & Pick<EntryDoc, 'series'>,
  createdAt: number,
): RmWithSeries {
  return {
    id,
    rmKg: data.rmKg,
    reps: data.reps,
    date: data.date,
    comment: data.comment,
    createdAt,
    series: data.series ?? [],
  };
}

export function toDetail(
  id: string,
  data: ExerciseDoc,
  entries: readonly RmWithSeries[],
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
    source: 'own',
    orphaned: false,
  };
}

/** Uno del catálogo: nombre, modo y observación del profe; marcas del atleta (009 tech §2). */
export function toCatalogDetail(
  id: string,
  item: Omit<CatalogItem, 'id'>,
  entries: readonly RmWithSeries[],
  createdAt: number,
): ExerciseDetail {
  return {
    id,
    name: item.name,
    gimnastico: item.gimnastico,
    createdAt,
    observacion: item.observacion,
    dolor: false,
    entries: sortEntries(entries),
    source: 'catalog',
    orphaned: item.deleted,
  };
}
