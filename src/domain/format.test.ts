import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  formatChange,
  formatDate,
  formatDateTime,
  formatDaysAgo,
  formatNumber,
  isToday,
  parseDecimal,
  todayLocal,
} from './format';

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

describe('formatChange (USO-A9)', () => {
  it.each([
    [2.5, 'kg', '+2,5\u00a0kg'],
    [-5, 'kg', '−5\u00a0kg'],
    [4, 'reps', '+4\u00a0reps'],
    [0, 'kg', 'igual'],
  ] as const)('%s %s → %s', (change, unit, expected) => {
    expect(formatChange(change, unit)).toBe(expected);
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

describe('formatDateTime', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('ATL-A7: muestra la fecha y la hora locales, con dos dígitos', () => {
    vi.stubEnv('TZ', 'America/Argentina/Buenos_Aires');
    // 02:05 UTC del 23 = 23:05 del 22 en Buenos Aires.
    expect(formatDateTime(Date.parse('2026-12-23T02:05:00Z'))).toBe('22/12/2026 a las 23:05');
    expect(formatDateTime(Date.parse('2026-01-03T12:07:00Z'))).toBe('03/01/2026 a las 09:07');
  });
});

describe('formatDaysAgo (ACC-A10)', () => {
  const now = new Date(2026, 11, 22, 1);
  it.each([
    ['hoy', new Date(2026, 11, 22, 0, 5)],
    ['ayer', new Date(2026, 11, 21, 23, 59)],
    ['ayer', new Date(2026, 11, 21, 0, 0)],
    ['hace 2 días', new Date(2026, 11, 20, 23)],
    ['hace 52 días', new Date(2026, 9, 31, 12)],
    // Reloj del celular atrasado respecto del servidor.
    ['hoy', new Date(2026, 11, 23, 0)],
  ])('%s: por fecha local, no por horas', (expected, date) => {
    expect(formatDaysAgo(date.getTime(), now)).toBe(expected);
  });
});

describe('isToday', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    ['un minuto antes de medianoche', '2026-12-22T02:59:00Z', false],
    ['a la medianoche', '2026-12-22T03:00:00Z', true],
    ['al final del mismo día', '2026-12-23T02:59:00Z', true],
    ['el mismo día de otro mes', '2026-11-22T15:00:00Z', false],
    ['mañana (reloj que volvió atrás)', '2026-12-23T03:00:00Z', false],
  ])('ATL-A7: compara la fecha local, no 24 horas: %s', (_name, instant, expected) => {
    vi.stubEnv('TZ', 'America/Argentina/Buenos_Aires');
    const now = new Date('2026-12-22T03:01:00Z');
    expect(isToday(Date.parse(instant), now)).toBe(expected);
  });
});
