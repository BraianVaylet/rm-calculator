import { describe, expect, it } from 'vitest';
import { type EntryDoc, toDetail, toEntry, toExerciseListItem } from './converters';

// Documentos de Firestore → modelos del dominio (000 tech §3). Los createdAt
// llegan ya resueltos a ms (pendingClock).
const ts = (ms: number) => ({ toMillis: () => ms });

const exerciseDoc = {
  name: 'Back squat',
  gimnastico: false,
  observacion: null,
  dolor: true,
  current: { rmKg: 100, reps: null, date: '2026-01-10' },
  createdAt: ts(1000),
  updatedAt: ts(2000),
};

describe('toExerciseListItem', () => {
  it('arma el ítem de lista con el current desnormalizado', () => {
    expect(toExerciseListItem('ex1', exerciseDoc)).toEqual({
      id: 'ex1',
      name: 'Back squat',
      gimnastico: false,
      observacion: null,
      dolor: true,
      currentRm: { rmKg: 100, date: '2026-01-10' },
      currentReps: null,
    });
  });

  it('un gimnástico muestra reps y current null no rompe', () => {
    expect(
      toExerciseListItem('ex2', {
        ...exerciseDoc,
        gimnastico: true,
        current: { rmKg: null, reps: 12, date: '2026-02-01' },
      }),
    ).toMatchObject({ currentRm: null, currentReps: { reps: 12, date: '2026-02-01' } });
    expect(toExerciseListItem('ex3', { ...exerciseDoc, current: null })).toMatchObject({
      currentRm: null,
      currentReps: null,
    });
  });
});

describe('toEntry', () => {
  it('arma el registro con el createdAt ya resuelto, sin campos extra', () => {
    const doc: EntryDoc = {
      rmKg: 80,
      reps: null,
      date: '2026-01-01',
      comment: 'ok',
      createdAt: ts(5),
    };
    expect(toEntry('en1', doc, 7)).toEqual({
      id: 'en1',
      rmKg: 80,
      reps: null,
      date: '2026-01-01',
      comment: 'ok',
      createdAt: 7,
    });
  });
});

describe('toDetail', () => {
  it('ordena los registros: fecha desc y, a igual fecha, el último cargado primero', () => {
    const entries = [
      { id: 'a', rmKg: 90, reps: null, date: '2025-12-01', comment: null, createdAt: 1 },
      { id: 'b', rmKg: 100, reps: null, date: '2026-01-10', comment: null, createdAt: 2 },
      { id: 'c', rmKg: 105, reps: null, date: '2026-01-10', comment: null, createdAt: 3 },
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
    });
  });
});
