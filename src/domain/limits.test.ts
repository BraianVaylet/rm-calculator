import { describe, expect, it } from 'vitest';
import { ALIAS_PATTERN, isExistingIsoDate, LIMITS } from './limits';

describe('LIMITS', () => {
  it('fija los límites de 000 tech §4, 010 tech §1, 016 tech §3 y 018 tech §3', () => {
    expect(LIMITS).toEqual({
      alias: { min: 2, max: 40 },
      password: { min: 8, max: 128 },
      exerciseName: { min: 1, max: 60 },
      comment: { max: 300 },
      observacion: { max: 500 },
      rmKg: { max: 1000 },
      reps: { min: 1, max: 1000 },
      customPct: { max: 200 },
      estimateReps: { min: 1, max: 20 },
      accessCode: { min: 6, max: 20 },
      accessMessage: { max: 300 },
      series: { perRm: 20, estimateReps: 10 },
    });
  });
});

describe('ALIAS_PATTERN', () => {
  it.each(['Ana Pérez', 'juan.cruz', 'Ñandú_2', 'a-b'])('acepta %s', (alias) => {
    expect(ALIAS_PATTERN.test(alias)).toBe(true);
  });

  it.each(['Ana!', 'emoji 💪', 'tab\tx', 'a@b'])('rechaza %s', (alias) => {
    expect(ALIAS_PATTERN.test(alias)).toBe(false);
  });
});

describe('isExistingIsoDate', () => {
  it.each(['2026-06-10', '2024-02-29', '2000-02-29', '2026-12-31'])('acepta %s', (date) => {
    expect(isExistingIsoDate(date)).toBe(true);
  });

  it.each([
    '2026-02-29', // no bisiesto
    '1900-02-29', // múltiplo de 100 no bisiesto
    '2026-13-01',
    '2026-00-10',
    '2026-04-31',
    '2026-1-01',
    '2026-01-1',
    '26-01-01',
    '2026/01/01',
    '',
    '2026-01-01T00:00',
  ])('rechaza %s', (date) => {
    expect(isExistingIsoDate(date)).toBe(false);
  });
});
