import { roundedEstimate } from './estimate';
import { formatNumber, parseDecimal, parseInteger } from './format';
import { LIMITS, MIN_ESTIMATE_RISE_KG } from './limits';
import type { IsoDate, RmEntry } from './models';
import type { SerieInput } from './schemas';

// Spec 018 tech §4.

/** Repeticiones con una carga, anotadas mientras un RM era el vigente. */
export type Serie = { id: string; reps: number; kg: number; date: IsoDate };

/** Un RM con sus series, en el orden en que se cargaron. */
export type RmWithSeries = RmEntry & { series: Serie[] };

/** El orden de la lista guardada es el de carga. Devuelve una lista nueva. */
export function newestFirst(series: readonly Serie[]): Serie[] {
  return [...series].reverse();
}

export function canAddSerie(count: number): boolean {
  return count < LIMITS.series.perRm;
}

/** «5 × 80 kg». Espacio duro: la cifra y la unidad no se separan al cortar la línea. */
export function serieText({ reps, kg }: Pick<Serie, 'reps' | 'kg'>): string {
  return `${reps} × ${formatNumber(kg)}\u00a0kg`;
}

export function seriesCountText(count: number): string {
  return count === 1 ? '1 serie' : `${count} series`;
}

export type SerieFormValues = { reps: string; kg: string };

/**
 * Formulario → input del repositorio. Lo vacío o ilegible viaja como `NaN`: así el esquema
 * informa los dos campos en una sola pasada, como en el formulario de registro.
 */
export function serieFormToInput(values: SerieFormValues, date: IsoDate): SerieInput {
  return {
    reps: parseInteger(values.reps) ?? Number.NaN,
    kg: parseDecimal(values.kg) ?? Number.NaN,
    date,
  };
}

export type RisenEstimate = { rmKg: number; serie: Serie };

/** El mejor RM estimado de las series, si supera al RM; `null` si no hay nada que avisar. */
export function risenEstimate(rmKg: number | null, series: readonly Serie[]): RisenEstimate | null {
  if (rmKg === null) return null;
  let best: RisenEstimate | null = null;
  for (const serie of series) {
    if (serie.reps > LIMITS.series.estimateReps) continue;
    const estimate = roundedEstimate(serie.kg, serie.reps);
    // Más que eso no se puede guardar como RM (EST-A5).
    if (estimate > LIMITS.rmKg.max) continue;
    // A igual estimado gana la última cargada, que viene después.
    if (!best || estimate >= best.rmKg) best = { rmKg: estimate, serie };
  }
  if (!best) return null;
  const rise = Math.round((best.rmKg - rmKg) * 100) / 100;
  return rise >= MIN_ESTIMATE_RISE_KG ? best : null;
}

/** «Tu RM estimado subió a 102,86 kg por tu serie de 2 × 100 kg.» (SER-A11). */
export function risenText({ rmKg, serie }: RisenEstimate): string {
  return `Tu RM estimado subió a ${formatNumber(rmKg)}\u00a0kg por tu serie de ${serieText(serie)}.`;
}
