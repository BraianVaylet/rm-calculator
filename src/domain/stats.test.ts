import { describe, expect, it } from 'vitest';
import type { RmEntry } from './models';
import { evolution, formatPercent, PERIODS, periodStart, type StatsRow, summarize } from './stats';

let nextId = 0;
function entry(
  date: string,
  rmKg: number | null,
  reps: number | null = null,
  createdAt = 0,
): RmEntry {
  nextId += 1;
  return { id: `e${nextId}`, date, rmKg, reps, comment: null, createdAt };
}

describe('periodStart (STA-A2, A10)', () => {
  it('STA-A2: cuatro períodos con sus textos, «Todo» al final', () => {
    expect(PERIODS.map((p) => p.label)).toEqual(['3 meses', '6 meses', '1 año', 'Todo']);
  });

  it.each([
    ['2026-12-16', '3m', '2026-09-16'],
    ['2026-03-15', '6m', '2025-09-15'],
    ['2026-12-16', '1y', '2025-12-16'],
    ['2026-05-31', '3m', '2026-02-28'],
    ['2028-05-31', '3m', '2028-02-29'],
    ['2028-02-29', '1y', '2027-02-28'],
  ] as const)(
    'STA-A10: %s − %s → %s (día inexistente → último del mes)',
    (today, period, start) => {
      expect(periodStart(today, period)).toBe(start);
    },
  );

  it('STA-A10: «Todo» no tiene inicio', () => {
    expect(periodStart('2026-12-16', 'all')).toBeNull();
  });
});

describe('evolution (STA-A3, A5)', () => {
  const start = '2026-06-16';

  it('STA-A3: base = la vigente al inicio del período, aunque en el período haya una sola marca', () => {
    const entries = [entry('2026-01-01', 100), entry('2026-10-01', 110)];
    expect(evolution(entries, false, start)).toEqual({
      status: 'ok',
      base: 100,
      current: 110,
      percent: 10,
    });
  });

  it('STA-A3: sin marca previa al inicio, la base es la primera del período', () => {
    const entries = [entry('2026-10-01', 120), entry('2026-07-01', 100)];
    expect(evolution(entries, false, start)).toMatchObject({
      base: 100,
      current: 120,
      percent: 20,
    });
  });

  it('STA-A3: la base usa la última anterior al inicio, no la primera de todas', () => {
    const entries = [entry('2025-01-01', 50), entry('2026-03-01', 100), entry('2026-10-01', 110)];
    expect(evolution(entries, false, start)).toMatchObject({ base: 100, percent: 10 });
  });

  it('STA-A3: con «Todo» la base es la primera marca', () => {
    const entries = [entry('2026-01-01', 80), entry('2026-06-01', 90), entry('2026-10-01', 100)];
    expect(evolution(entries, false, null)).toMatchObject({ base: 80, current: 100, percent: 25 });
  });

  it('STA-A3: gimnástico compara reps y omite las marcas sin reps', () => {
    const entries = [
      entry('2026-01-01', null, 10),
      entry('2026-02-01', 60, null),
      entry('2026-03-01', null, 12),
    ];
    expect(evolution(entries, true, null)).toEqual({
      status: 'ok',
      base: 10,
      current: 12,
      percent: 20,
    });
  });

  it('mismo día: manda el `createdAt` más nuevo como vigente', () => {
    const entries = [
      entry('2026-01-01', 100),
      entry('2026-10-01', 110, null, 2),
      entry('2026-10-01', 105, null, 1),
    ];
    expect(evolution(entries, false, null)).toMatchObject({ current: 110 });
  });

  it('una baja da porcentaje negativo', () => {
    const entries = [entry('2026-01-01', 100), entry('2026-10-01', 90)];
    expect(evolution(entries, false, null)).toMatchObject({ percent: -10 });
  });

  it('STA-A5: una sola marca → single', () => {
    expect(evolution([entry('2026-10-01', 100)], false, start)).toEqual({ status: 'single' });
  });

  it('STA-A5: varias marcas, ninguna dentro del período → stale', () => {
    const entries = [entry('2026-01-01', 100), entry('2026-02-01', 110)];
    expect(evolution(entries, false, start)).toEqual({ status: 'stale' });
  });

  it('sin marcas con valor → none', () => {
    expect(evolution([], false, null)).toEqual({ status: 'none' });
    expect(evolution([entry('2026-01-01', 100)], true, null)).toEqual({ status: 'none' });
  });
});

describe('summarize (STA-A6, A7)', () => {
  const row = (name: string, evo: StatsRow['evolution']): StatsRow => ({
    id: name,
    name,
    gimnastico: false,
    evolution: evo,
  });
  const ok = (percent: number) => ({ status: 'ok' as const, base: 100, current: 100, percent });

  it('STA-A6: % de mayor a menor; los que no tienen % al final por nombre; sin marcas afuera', () => {
    const result = summarize([
      row('Back squat', ok(20)),
      row('Snatch', { status: 'single' }),
      row('Clean', ok(10)),
      row('Deadlift', { status: 'stale' }),
      row('Burpee', { status: 'none' }),
    ]);
    expect(result.rows.map((r) => r.name)).toEqual(['Back squat', 'Clean', 'Deadlift', 'Snatch']);
  });

  it('STA-A7: promedio simple de los % y cuántos entran', () => {
    const result = summarize([row('A', ok(20)), row('B', { status: 'single' }), row('C', ok(10))]);
    expect(result.average).toBe(15);
    expect(result.count).toBe(2);
  });

  it('STA-A7: sin ningún % → promedio null', () => {
    expect(summarize([row('A', { status: 'stale' })])).toMatchObject({ average: null, count: 0 });
  });

  it('desempata por nombre con criterio es-AR (acentos y mayúsculas)', () => {
    const result = summarize([row('Ñandú', ok(5)), row('Nado', ok(5)), row('arranque', ok(5))]);
    expect(result.rows.map((r) => r.name)).toEqual(['arranque', 'Nado', 'Ñandú']);
  });
});

describe('formatPercent (STA-A4)', () => {
  it.each([
    [12.46, '+12,5 %'],
    [-3.21, '−3,2 %'],
    [0, '0 %'],
    [-0.04, '0 %'],
    [0.04, '0 %'],
    [100, '+100 %'],
    [10, '+10 %'],
  ])('%s → %s', (value, text) => {
    expect(formatPercent(value)).toBe(text);
  });
});
