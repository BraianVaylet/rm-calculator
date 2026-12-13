import { describe, expect, it } from 'vitest';
import { techniqueImageUrl } from './techniqueImages';

// EJE-A21: el nombre resuelve a una URL servida por Vite, o a nada.
describe('techniqueImageUrl', () => {
  it.each([
    ['Back SQ', 'back-sq.webp'],
    ['Clean', 'front-sq-clean.webp'],
    ['front sq', 'front-sq-clean.webp'],
    [' Thruster ', 'thruster.webp'],
  ])('%s → %s', (name, file) => {
    expect(techniqueImageUrl(name)).toMatch(new RegExp(`/${file.replace('.', '\\.')}`));
  });

  it('las once claves de la tabla tienen su archivo', () => {
    const names = [
      'Back SQ',
      'Front SQ',
      'Clean',
      'Snatch',
      'Split Jerk',
      'DL',
      'Push Press',
      'Press Militar',
      'Floor Press',
      'Hip Thrust',
      'Thruster',
    ];
    for (const name of names) expect(techniqueImageUrl(name), name).not.toBeNull();
  });

  it.each(['Muscle-up', '', 'constructor'])('%s no tiene imagen', (name) => {
    expect(techniqueImageUrl(name)).toBeNull();
  });
});
