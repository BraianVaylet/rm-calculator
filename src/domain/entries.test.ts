import { describe, expect, it } from 'vitest';
import {
  buildEntry,
  buildEntryPayload,
  canRemoveEntry,
  parseReps,
  parseRm,
  pickCurrent,
  sortEntries,
} from './entries';
import { AppError } from './errors';
import type { RmEntry } from './models';

const entry = (id: string, date: string, createdAt: number, rmKg = 100): RmEntry => ({
  id,
  rmKg,
  reps: null,
  date,
  comment: null,
  createdAt,
});

function thrownBy(fn: () => unknown): AppError {
  try {
    fn();
  } catch (error) {
    if (error instanceof AppError) return error;
    throw error;
  }
  throw new Error('no lanzó');
}

describe('sortEntries', () => {
  it('ordena por fecha descendente y, a igual fecha, el último cargado primero (REG-A6)', () => {
    const entries = [
      entry('a', '2026-01-10', 1),
      entry('b', '2026-03-01', 2),
      entry('c', '2026-01-10', 5),
    ];
    expect(sortEntries(entries).map((e) => e.id)).toEqual(['b', 'c', 'a']);
  });

  it('no muta la lista recibida', () => {
    const entries = [entry('a', '2026-01-01', 1), entry('b', '2026-02-01', 2)];
    sortEntries(entries);
    expect(entries.map((e) => e.id)).toEqual(['a', 'b']);
  });
});

describe('pickCurrent', () => {
  it('toma el primero del orden como vigente', () => {
    expect(pickCurrent([entry('a', '2026-01-10', 1, 90), entry('b', '2026-01-10', 2, 95)])).toEqual(
      { rmKg: 95, reps: null, date: '2026-01-10' },
    );
  });

  it('un registro más viejo no cambia la vigente (REG-A7)', () => {
    const vigente = entry('v', '2026-05-01', 1, 100);
    const viejo = entry('o', '2025-12-01', 9, 120);
    expect(pickCurrent([vigente, viejo])?.rmKg).toBe(100);
  });

  it('sin registros no hay vigente', () => {
    expect(pickCurrent([])).toBeNull();
  });
});

describe('buildEntry', () => {
  it('en modo común guarda kg y descarta reps (REG-A5)', () => {
    expect(
      buildEntry(false, { rmKg: 80, reps: 5, date: '2026-06-10', comment: 'con cinturón' }),
    ).toEqual({ rmKg: 80, reps: null, date: '2026-06-10', comment: 'con cinturón' });
  });

  it('en modo gimnástico guarda reps y descarta kg (REG-A5)', () => {
    expect(buildEntry(true, { rmKg: 80, reps: 12, date: '2026-06-10', comment: null })).toEqual({
      rmKg: null,
      reps: 12,
      date: '2026-06-10',
      comment: null,
    });
  });

  it('en modo gimnástico las reps son opcionales', () => {
    expect(
      buildEntry(true, { rmKg: null, reps: null, date: '2026-06-10', comment: null }).reps,
    ).toBeNull();
  });

  it('en modo común sin kg es un error de validación en rmKg', () => {
    const error = thrownBy(() =>
      buildEntry(false, { rmKg: null, reps: null, date: '2026-06-10', comment: null }),
    );
    expect(error.code).toBe('VALIDATION');
    expect(error.fields).toEqual({ rmKg: ['Ingresá un número mayor a 0'] });
  });

  it('comentario vacío se guarda como null', () => {
    expect(
      buildEntry(false, { rmKg: 80, reps: null, date: '2026-06-10', comment: '' }).comment,
    ).toBeNull();
  });
});

describe('canRemoveEntry', () => {
  it('no se puede borrar el único registro (REG-A14)', () => {
    expect(canRemoveEntry(1)).toBe(false);
    expect(canRemoveEntry(2)).toBe(true);
  });
});

describe('parseRm', () => {
  it.each([
    ['100', 100],
    ['72,5', 72.5],
    [' 72.5 ', 72.5],
  ])('%s → %s', (input, expected) => {
    expect(parseRm(input)).toBe(expected);
  });

  it.each(['', '0', '-5', 'abc'])('%s → null', (input) => {
    expect(parseRm(input)).toBeNull();
  });
});

describe('parseReps', () => {
  it.each([
    ['12', 12],
    [' 3 ', 3],
  ])('%s → %s', (input, expected) => {
    expect(parseReps(input)).toBe(expected);
  });

  it.each(['', '0', '2.5', '2,5', '-1', 'x'])('%s → null', (input) => {
    expect(parseReps(input)).toBeNull();
  });
});

describe('buildEntryPayload', () => {
  const values = { rm: '', reps: '', date: '2026-06-10', comment: '  ' };

  it('modo común: arma el payload con kg parseado y comentario recortado', () => {
    expect(buildEntryPayload(false, { ...values, rm: '72,5', comment: ' sin dolor ' })).toEqual({
      rmKg: 72.5,
      date: '2026-06-10',
      comment: 'sin dolor',
    });
  });

  it('modo común: kg inválido es error en rmKg', () => {
    expect(thrownBy(() => buildEntryPayload(false, { ...values, rm: '0' })).fields).toEqual({
      rmKg: ['Ingresá un número mayor a 0'],
    });
  });

  it('modo gimnástico: reps vacías es válido', () => {
    expect(buildEntryPayload(true, values)).toEqual({ date: '2026-06-10' });
  });

  it('modo gimnástico: reps inválidas es error en reps', () => {
    expect(thrownBy(() => buildEntryPayload(true, { ...values, reps: '2.5' })).fields).toEqual({
      reps: ['Ingresá un número entero mayor a 0'],
    });
  });

  it('modo gimnástico: ignora lo que haya en el campo de kg', () => {
    expect(buildEntryPayload(true, { ...values, rm: 'basura', reps: '10' })).toEqual({
      reps: 10,
      date: '2026-06-10',
    });
  });
});
