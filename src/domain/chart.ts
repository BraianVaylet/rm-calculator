// Spec 008 tech §1: geometría del gráfico de progresión, pura y sin DOM.
import { formatDate, formatNumber } from './format';
import type { IsoDate, RmEntry } from './models';

export type ChartPoint = {
  id: string;
  date: IsoDate;
  value: number;
  comment: string | null;
  x: number;
  y: number;
};

export type ProgressPoint = Omit<ChartPoint, 'x' | 'y'>;

/** Puntos en orden cronológico (fecha y, en la misma fecha, `createdAt`). Sin valor → se omite. */
export function progressPoints(entries: readonly RmEntry[], gimnastico: boolean): ProgressPoint[] {
  return [...entries]
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt)
    .flatMap((entry) => {
      const value = gimnastico ? entry.reps : entry.rmKg;
      return value == null
        ? []
        : [{ id: entry.id, date: entry.date, value, comment: entry.comment }];
    });
}

const MS_PER_DAY = 86_400_000;

/** Número de día de una fecha de calendario: en UTC para que ningún huso corra el día. */
export function dayNumber(date: IsoDate): number {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number];
  return Date.UTC(year, month - 1, day) / MS_PER_DAY;
}

export type ChartBox = { width: number; height: number; padding: number };

/** Rango Y mínimo: una línea plana no colapsa la escala. */
const MIN_SPAN = { kg: 5, reps: 2 } as const;

/** Escala lineal de `[d0, d1]` a `[r0, r1]`; un dominio de un solo valor cae al medio. */
function scale(d0: number, d1: number, r0: number, r1: number) {
  return (value: number) =>
    d1 === d0 ? (r0 + r1) / 2 : r0 + ((value - d0) / (d1 - d0)) * (r1 - r0);
}

/** Posiciones en la caja: x en días reales (GRA-A7), y invertida con margen. */
export function layout(
  points: readonly ProgressPoint[],
  box: ChartBox,
  gimnastico: boolean,
): ChartPoint[] {
  const days = points.map((point) => dayNumber(point.date));
  const values = points.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const margin = Math.max((max - min) * 0.1, (gimnastico ? MIN_SPAN.reps : MIN_SPAN.kg) / 2);
  const x = scale(Math.min(...days), Math.max(...days), box.padding, box.width - box.padding);
  const y = scale(min - margin, max + margin, box.height - box.padding, box.padding);
  return points.map((point, index) => ({
    ...point,
    x: x(days[index] as number),
    y: y(point.value),
  }));
}

/** Índice del punto de x más cercano; en empate, el más reciente (el último en el orden). */
export function nearestIndex(points: readonly ChartPoint[], x: number): number {
  let best = 0;
  points.forEach((point, index) => {
    const current = points[best] as ChartPoint;
    if (Math.abs(point.x - x) <= Math.abs(current.x - x)) best = index;
  });
  return best;
}

/** Valor con su unidad: `72,5 kg` o `12 reps`. */
export function formatValue(value: number, gimnastico: boolean): string {
  return `${formatNumber(value)} ${gimnastico ? 'reps' : 'kg'}`;
}

/** Nombre accesible del gráfico (GRA-A8). */
export function chartLabel(points: readonly ChartPoint[], gimnastico: boolean): string {
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last) return 'Progreso';
  return `Progreso: de ${formatValue(first.value, gimnastico)} el ${formatDate(first.date)} a ${formatValue(last.value, gimnastico)} el ${formatDate(last.date)}`;
}
