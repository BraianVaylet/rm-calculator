import { describe, expect, it } from 'vitest';
import {
  chartLabel,
  dayNumber,
  layout,
  nearestIndex,
  type ProgressPoint,
  progressPoints,
} from './chart';
import type { RmEntry } from './models';

let seq = 0;
function entry(date: string, rmKg: number | null, extra: Partial<RmEntry> = {}): RmEntry {
  seq += 1;
  return { id: `e${seq}`, date, rmKg, reps: null, comment: null, createdAt: seq, ...extra };
}

describe('progressPoints (GRA-A1)', () => {
  it('ordena por fecha y, en la misma fecha, por createdAt', () => {
    const late = entry('2026-03-01', 90, { createdAt: 20 });
    const early = entry('2026-03-01', 85, { createdAt: 10 });
    const first = entry('2026-01-01', 80, { comment: 'con cinturón' });
    // El historial llega del más nuevo al más viejo.
    expect(progressPoints([late, early, first], false)).toEqual([
      { id: first.id, date: '2026-01-01', value: 80, comment: 'con cinturón' },
      { id: early.id, date: '2026-03-01', value: 85, comment: null },
      { id: late.id, date: '2026-03-01', value: 90, comment: null },
    ]);
  });

  it('en gimnásticos usa reps y omite los registros sin valor', () => {
    const entries = [
      entry('2026-03-01', 100, { reps: 12 }),
      entry('2026-02-01', 90, { reps: null }),
      entry('2026-01-01', null, { reps: 8 }),
    ];
    expect(progressPoints(entries, true).map((point) => point.value)).toEqual([8, 12]);
    expect(progressPoints(entries, false).map((point) => point.value)).toEqual([90, 100]);
  });

  it('no muta la lista recibida', () => {
    const entries = [entry('2026-03-01', 90), entry('2026-01-01', 80)];
    const copy = [...entries];
    progressPoints(entries, false);
    expect(entries).toEqual(copy);
  });
});

describe('dayNumber (GRA-A7)', () => {
  it('cuenta días de calendario, sin huso horario', () => {
    expect(dayNumber('2024-03-01') - dayNumber('2024-02-28')).toBe(2);
    expect(dayNumber('2026-12-31') - dayNumber('2026-01-01')).toBe(364);
    expect(Number.isInteger(dayNumber('2026-06-15'))).toBe(true);
  });
});

const BOX = { width: 320, height: 160, padding: 24 };
const point = (date: string, value: number, id = date): ProgressPoint => ({
  id,
  date,
  value,
  comment: null,
});

describe('layout (GRA-A7)', () => {
  it('x proporcional a los días: 1 día contra 300 días', () => {
    const [a, b, c] = layout(
      [point('2026-01-01', 80), point('2026-01-02', 85), point('2026-10-28', 100)],
      BOX,
      false,
    );
    expect(a?.x).toBe(24);
    expect(c?.x).toBe(296);
    // 1 de 300 días: el segundo queda pegado al primero.
    expect(b?.x).toBeCloseTo(24 + 272 / 300, 10);
  });

  it('misma fecha → mismo x; una sola fecha → todos al centro', () => {
    const same = layout([point('2026-01-01', 80, 'a'), point('2026-01-01', 90, 'b')], BOX, false);
    expect(same.map((p) => p.x)).toEqual([160, 160]);
  });

  it('y invertida: el mayor arriba; el rango lleva 10 % de margen por lado', () => {
    const [low, high] = layout([point('2026-01-01', 80), point('2026-02-01', 140)], BOX, false);
    // Rango 60 → margen 6 por lado: dominio [74, 146] en [136, 24].
    expect(high?.y).toBeCloseTo(24 + (112 * 6) / 72, 10);
    expect(low?.y).toBeCloseTo(136 - (112 * 6) / 72, 10);
    expect(high?.y).toBeLessThan(low?.y ?? 0);
  });

  it('valores iguales → línea al medio y rango mínimo de 5 kg (2 reps en gimnásticos)', () => {
    const flat = layout([point('2026-01-01', 100), point('2026-02-01', 100)], BOX, false);
    expect(flat.map((p) => p.y)).toEqual([80, 80]);
    // Con 1 kg de diferencia manda el margen mínimo (2,5 por lado): dominio [97,5, 103,5].
    const [a, b] = layout([point('2026-01-01', 100), point('2026-02-01', 101)], BOX, false);
    expect((a?.y ?? 0) - (b?.y ?? 0)).toBeCloseTo(112 / 6, 10);
    // En reps, 1 por lado: dominio [9, 12].
    const [c, d] = layout([point('2026-01-01', 10), point('2026-02-01', 11)], BOX, true);
    expect((c?.y ?? 0) - (d?.y ?? 0)).toBeCloseTo(112 / 3, 10);
  });

  it('conserva los datos del punto', () => {
    const [only] = layout([{ ...point('2026-01-01', 80), comment: 'ok' }], BOX, false);
    expect(only).toMatchObject({ id: '2026-01-01', date: '2026-01-01', value: 80, comment: 'ok' });
  });
});

describe('nearestIndex (GRA-A3)', () => {
  const placed = layout(
    [
      point('2026-01-01', 80, 'a'),
      point('2026-01-11', 85, 'b'),
      point('2026-01-11', 90, 'c'),
      point('2026-01-21', 95, 'd'),
    ],
    BOX,
    false,
  );

  it('elige el punto de x más cercano al toque', () => {
    expect(placed.map((p) => p.x)).toEqual([24, 160, 160, 296]);
    expect(nearestIndex(placed, 0)).toBe(0);
    expect(nearestIndex(placed, 91)).toBe(0);
    expect(nearestIndex(placed, 300)).toBe(3);
    expect(nearestIndex(placed, 240)).toBe(3);
  });

  it('en empate elige el más reciente', () => {
    // Misma fecha: b y c en el mismo x.
    expect(nearestIndex(placed, 160)).toBe(2);
    // Equidistante entre a (24) y b/c (160).
    expect(nearestIndex(placed, 92)).toBe(2);
  });
});

describe('chartLabel (GRA-A8)', () => {
  it('resume la progresión con el primer y el último punto', () => {
    const points = layout(
      [point('2026-02-01', 80), point('2026-06-01', 92.5), point('2026-12-01', 100)],
      BOX,
      false,
    );
    expect(chartLabel(points, false)).toBe(
      'Progreso: de 80 kg el 01/02/2026 a 100 kg el 01/12/2026',
    );
  });

  it('en gimnásticos habla de reps, con decimales es-AR en kg', () => {
    const reps = layout([point('2026-01-05', 8), point('2026-03-05', 12)], BOX, true);
    expect(chartLabel(reps, true)).toBe(
      'Progreso: de 8 reps el 05/01/2026 a 12 reps el 05/03/2026',
    );
    const kg = layout([point('2026-01-05', 72.5), point('2026-03-05', 75)], BOX, false);
    expect(chartLabel(kg, false)).toBe('Progreso: de 72,5 kg el 05/01/2026 a 75 kg el 05/03/2026');
  });
});
