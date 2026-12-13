import { describe, expect, it } from 'vitest';
import { loadLabel, loadLevel } from './load';

describe('loadLevel (design-system/03-carga.md)', () => {
  it.each([
    [0, 1, 'Liviana'],
    [60, 1, 'Liviana'],
    [60.5, 2, 'Moderada'],
    [65, 2, 'Moderada'],
    [75, 2, 'Moderada'],
    [76, 3, 'Media'],
    [85, 3, 'Media'],
    [86, 4, 'Pesada'],
    [94, 4, 'Pesada'],
    [95, 5, 'Máxima'],
    [100, 5, 'Máxima'],
    [150, 5, 'Máxima'],
  ])('%s %% → nivel %s (%s)', (pct, level, label) => {
    expect(loadLevel(pct)).toEqual({ level, label });
  });
});

describe('loadLabel', () => {
  it.each([
    [1, 'Liviana'],
    [2, 'Moderada'],
    [3, 'Media'],
    [4, 'Pesada'],
    [5, 'Máxima'],
  ] as const)('nivel %s → %s', (level, label) => {
    expect(loadLabel(level)).toBe(label);
  });
});
