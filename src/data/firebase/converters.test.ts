import { describe, expect, it } from 'vitest';
import { type EntryDoc, toCatalogDetail, toDetail, toEntry } from './converters';

// Documentos de Firestore → modelos del dominio (000 tech §3). Los createdAt
// llegan ya resueltos a ms (pendingClock).
const ts = (ms: number) => ({ toMillis: () => ms });

const exerciseDoc = {
  source: 'own' as const,
  name: 'Back squat',
  gimnastico: false,
  observacion: null,
  dolor: true,
  current: { rmKg: 100, reps: null, date: '2026-01-10' },
  createdAt: ts(1000),
  updatedAt: ts(2000),
};

describe('toEntry', () => {
  const doc: EntryDoc = {
    rmKg: 80,
    reps: null,
    date: '2026-01-01',
    comment: 'ok',
    createdAt: ts(5),
  };

  it('arma el registro con el createdAt ya resuelto, sin campos extra', () => {
    expect(toEntry('en1', doc, 7)).toEqual({
      id: 'en1',
      rmKg: 80,
      reps: null,
      date: '2026-01-01',
      comment: 'ok',
      createdAt: 7,
      series: [],
    });
  });

  it('SER-A14: uno guardado antes de las series no tiene el campo; con él, pasan en su orden', () => {
    const series = [
      { id: 's1', reps: 5, kg: 80, date: '2026-01-02' },
      { id: 's2', reps: 3, kg: 90, date: '2026-01-01' },
    ];
    expect(toEntry('en1', doc, 7).series).toEqual([]);
    expect(toEntry('en1', { ...doc, series }, 7).series).toEqual(series);
  });
});

describe('toDetail', () => {
  it('ordena los registros: fecha desc y, a igual fecha, el último cargado primero', () => {
    const rest = { reps: null, comment: null, series: [] };
    const entries = [
      { id: 'a', rmKg: 90, date: '2025-12-01', createdAt: 1, ...rest },
      { id: 'b', rmKg: 100, date: '2026-01-10', createdAt: 2, ...rest },
      { id: 'c', rmKg: 105, date: '2026-01-10', createdAt: 3, ...rest },
    ];
    const detail = toDetail('ex1', exerciseDoc, entries, 1000);
    expect(detail).toEqual({
      id: 'ex1',
      name: 'Back squat',
      gimnastico: false,
      observacion: null,
      dolor: true,
      createdAt: 1000,
      entries: [entries[2], entries[1], entries[0]],
      source: 'own',
      orphaned: false,
    });
  });
});

describe('toCatalogDetail (009 tech §2)', () => {
  const item = {
    name: 'Dominadas',
    gimnastico: true,
    observacion: 'Estrictas',
    deleted: true,
    createdAt: ts(500),
    updatedAt: ts(600),
  };

  it('toma nombre, modo y observación del profe; sin dolor; huérfano si está borrado', () => {
    const entry = {
      id: 'a',
      rmKg: null,
      reps: 8,
      date: '2026-01-10',
      comment: null,
      createdAt: 1,
      series: [],
    };
    expect(toCatalogDetail('dom', item, [entry], 700)).toEqual({
      id: 'dom',
      name: 'Dominadas',
      gimnastico: true,
      observacion: 'Estrictas',
      dolor: false,
      createdAt: 700,
      entries: [entry],
      source: 'catalog',
      orphaned: true,
    });
    expect(toCatalogDetail('dom', { ...item, deleted: false }, [], 700).orphaned).toBe(false);
  });
});
