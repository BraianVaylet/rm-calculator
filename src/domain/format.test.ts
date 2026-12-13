import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatDate, formatNumber, parseDecimal, todayLocal } from './format';

describe('parseDecimal', () => {
  it.each([
    ['78,25', 78.25],
    ['78.25', 78.25],
    [' 100 ', 100],
    ['0', 0],
    ['-5', -5],
  ])('%s → %s', (input, expected) => {
    expect(parseDecimal(input)).toBe(expected);
  });

  it.each(['', '   ', 'abc', '1,2,3', '1.2.3', 'Infinity', '12kg'])('%s → null', (input) => {
    expect(parseDecimal(input)).toBeNull();
  });
});

// FUN-A7: números y fechas con formato argentino.
describe('formatNumber', () => {
  it.each([
    [78.25, '78,25'],
    [80, '80'],
    [57.5, '57,5'],
    [56.25000000000001, '56,25'],
    [72.499, '72,5'],
    [0.1 + 0.2, '0,3'],
  ])('%s → %s', (value, expected) => {
    expect(formatNumber(value)).toBe(expected);
  });
});

describe('formatDate', () => {
  it('convierte YYYY-MM-DD a dd/mm/aaaa sin pasar por zonas horarias', () => {
    expect(formatDate('2026-06-10')).toBe('10/06/2026');
    expect(formatDate('2024-02-29')).toBe('29/02/2024');
  });
});

describe('todayLocal', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('usa la fecha local del dispositivo, no la UTC', () => {
    vi.stubEnv('TZ', 'America/Argentina/Buenos_Aires');
    // 01:30 UTC del 11 = 22:30 del 10 en Buenos Aires.
    expect(todayLocal(new Date('2026-06-11T01:30:00Z'))).toBe('2026-06-10');
  });

  it('rellena mes y día con cero', () => {
    vi.stubEnv('TZ', 'UTC');
    expect(todayLocal(new Date('2026-01-05T12:00:00Z'))).toBe('2026-01-05');
  });
});
