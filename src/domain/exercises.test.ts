import { describe, expect, it } from 'vitest';
import {
  DEFAULT_EXERCISES,
  DEFAULT_RM_KG,
  defaultSeed,
  sortByName,
  techniqueImageFor,
  toListItem,
} from './exercises';
import type { Exercise } from './models';

describe('defaultSeed', () => {
  it('arma los 11 ejercicios precargados con RM 20 kg en la fecha dada (EJE-A1)', () => {
    const seed = defaultSeed('2026-12-08');

    expect(seed.map((s) => s.name)).toEqual([
      'Back SQ',
      'Front SQ',
      'Snatch',
      'Clean',
      'Split Jerk',
      'DL',
      'Push Press',
      'Press Militar',
      'Floor Press',
      'Hip Thrust',
      'Thruster',
    ]);
    expect(DEFAULT_RM_KG).toBe(20);
    for (const item of seed) {
      expect(item.entry).toEqual({ rmKg: 20, reps: null, date: '2026-12-08', comment: null });
    }
  });

  it('expone el catálogo como lista inmutable', () => {
    expect(Object.isFrozen(DEFAULT_EXERCISES)).toBe(true);
  });
});

describe('sortByName', () => {
  it('ordena sin distinguir mayúsculas (EJE-A4)', () => {
    const items = [{ name: 'snatch' }, { name: 'Back SQ' }, { name: 'clean' }];
    expect(sortByName(items).map((i) => i.name)).toEqual(['Back SQ', 'clean', 'snatch']);
  });

  it('ignora acentos al comparar', () => {
    const items = [{ name: 'Remo' }, { name: 'Árbol' }, { name: 'abdominales' }];
    expect(sortByName(items).map((i) => i.name)).toEqual(['abdominales', 'Árbol', 'Remo']);
  });

  it('no muta la lista recibida', () => {
    const items = [{ name: 'b' }, { name: 'a' }];
    sortByName(items);
    expect(items.map((i) => i.name)).toEqual(['b', 'a']);
  });
});

describe('techniqueImageFor', () => {
  it.each([
    ['Back SQ', 'back-sq'],
    ['front sq', 'front-sq-clean'],
    ['Clean', 'front-sq-clean'],
    ['  SNATCH ', 'snatch'],
    ['Split Jerk', 'split-jerk'],
    ['DL', 'dl'],
    ['Push Press', 'push-press'],
    ['Press Militar', 'press-militar'],
    ['Floor Press', 'floor-press'],
    ['Hip Thrust', 'hip-thrust'],
    ['Thruster', 'thruster'],
  ])('%s → %s (EJE-A21)', (name, asset) => {
    expect(techniqueImageFor(name)).toBe(asset);
  });

  it.each(['Muscle-up', 'Back  SQ', 'Clean & Jerk', '', 'constructor', 'toString'])(
    '%s no tiene imagen',
    (name) => {
      expect(techniqueImageFor(name)).toBeNull();
    },
  );
});

describe('toListItem', () => {
  const base: Exercise = {
    id: 'e1',
    name: 'Snatch',
    gimnastico: false,
    observacion: null,
    dolor: false,
    current: null,
  };

  it('expone el RM vigente solo si tiene kg', () => {
    const item = toListItem({ ...base, current: { rmKg: 60, reps: null, date: '2026-06-10' } });
    expect(item.currentRm).toEqual({ rmKg: 60, date: '2026-06-10' });
    expect(item.currentReps).toBeNull();
  });

  it('expone las reps vigentes solo si tiene reps', () => {
    const item = toListItem({
      ...base,
      gimnastico: true,
      current: { rmKg: null, reps: 12, date: '2026-06-10' },
    });
    expect(item.currentRm).toBeNull();
    expect(item.currentReps).toEqual({ reps: 12, date: '2026-06-10' });
  });

  it('sin registro vigente no muestra ninguno', () => {
    expect(toListItem(base)).toEqual({
      id: 'e1',
      name: 'Snatch',
      gimnastico: false,
      observacion: null,
      dolor: false,
      currentRm: null,
      currentReps: null,
    });
  });
});
