// Spec 011 tech §1: estadísticas puras, sin `Date.now()`; «hoy» llega de la UI.
import { progressPoints } from './chart';
import { formatNumber } from './format';
import type { IsoDate, RmEntry } from './models';

export type Period = '3m' | '6m' | '1y' | 'all';

/** STA-A2: en el orden del selector. */
export const PERIODS: readonly { value: Period; label: string }[] = [
  { value: '3m', label: '3 meses' },
  { value: '6m', label: '6 meses' },
  { value: '1y', label: '1 año' },
  { value: 'all', label: 'Todo' },
];

const MONTHS: Record<Exclude<Period, 'all'>, number> = { '3m': 3, '6m': 6, '1y': 12 };

/** STA-A10: hoy menos N meses calendario; un día que no existe cae en el último del mes. */
export function periodStart(today: IsoDate, period: Period): IsoDate | null {
  if (period === 'all') return null;
  const [year, month, day] = today.split('-').map(Number) as [number, number, number];
  const total = year * 12 + (month - 1) - MONTHS[period];
  const y = Math.floor(total / 12);
  const m = (total % 12) + 1;
  // Día 0 del mes siguiente = último día de `m`; en UTC para que ningún huso lo corra.
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${y}-${pad(m)}-${pad(Math.min(day, lastDay))}`;
}

export type Evolution =
  /** `percent` sin redondear: el redondeo es de presentación (`formatPercent`). */
  | { status: 'ok'; base: number; current: number; percent: number }
  /** Una sola marca con valor (STA-A5). */
  | { status: 'single' }
  /** Dos marcas o más, ninguna dentro del período (STA-A5). */
  | { status: 'stale' }
  /** Ninguna marca con valor en el modo actual. */
  | { status: 'none' };

/**
 * STA-A3: de la marca vigente al inicio del período (o la primera del período si no
 * había) a la vigente hoy. `start` null = «Todo»: desde la primera marca.
 */
export function evolution(
  entries: readonly RmEntry[],
  gimnastico: boolean,
  start: IsoDate | null,
): Evolution {
  const points = progressPoints(entries, gimnastico);
  const current = points.at(-1);
  if (!current) return { status: 'none' };
  if (points.length === 1) return { status: 'single' };
  if (start !== null && current.date < start) return { status: 'stale' };
  const before = start === null ? [] : points.filter((point) => point.date < start);
  // Sin `stale`, la vigente cae dentro del período: el `find` siempre encuentra algo.
  const base =
    before.at(-1) ?? points.find((point) => start === null || point.date >= start) ?? current;
  return {
    status: 'ok',
    base: base.value,
    current: current.value,
    percent: ((current.value - base.value) / base.value) * 100,
  };
}

export type StatsRow = { id: string; name: string; gimnastico: boolean; evolution: Evolution };

export type StatsSummary = {
  /** Sin los `none`. Primero los `ok` por % desc; después el resto (STA-A6). */
  rows: StatsRow[];
  /** Promedio simple de los `ok`; `null` si no hay ninguno (STA-A7). */
  average: number | null;
  count: number;
};

const byName = (a: StatsRow, b: StatsRow) => a.name.localeCompare(b.name, 'es');

const percentOf = (row: StatsRow) => (row.evolution.status === 'ok' ? row.evolution.percent : null);

export function summarize(rows: readonly StatsRow[]): StatsSummary {
  const visible = rows.filter((row) => row.evolution.status !== 'none');
  const withPercent = visible.filter((row) => percentOf(row) !== null);
  const rest = visible.filter((row) => percentOf(row) === null);
  withPercent.sort((a, b) => (percentOf(b) ?? 0) - (percentOf(a) ?? 0) || byName(a, b));
  rest.sort(byName);
  const percents = withPercent.map((row) => percentOf(row) ?? 0);
  const average =
    percents.length === 0 ? null : percents.reduce((sum, p) => sum + p, 0) / percents.length;
  return { rows: [...withPercent, ...rest], average, count: percents.length };
}

/** STA-A4: un decimal, con signo; lo que redondea a cero es «0 %» (nunca «−0 %»). */
export function formatPercent(percent: number): string {
  const rounded = Math.round(percent * 10) / 10;
  if (rounded === 0) return '0 %';
  const sign = rounded > 0 ? '+' : '−';
  return `${sign}${formatNumber(Math.abs(rounded))} %`;
}
