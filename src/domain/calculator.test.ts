import { describe, expect, it } from 'vitest';
import {
  calculate,
  DEFAULT_PCT,
  DEFAULT_ROUND,
  PRESET_PCTS,
  parseRoundOption,
  percentWeight,
  ROUND_OPTIONS,
  roundTo,
} from './calculator';

describe('constantes', () => {
  it('chips 65–95, 80 % y redondeo Aproximado por defecto (CAL-A3, A5)', () => {
    expect(PRESET_PCTS).toEqual([65, 75, 80, 85, 90, 95]);
    expect(DEFAULT_PCT).toBe(80);
    expect(ROUND_OPTIONS).toEqual(['exact', 'approx']);
    expect(DEFAULT_ROUND).toBe('approx');
  });
});

describe('percentWeight y roundTo (CAL-A9)', () => {
  it('85 % de 100 kg = 85', () => {
    expect(percentWeight(100, 85)).toBe(85);
  });

  it('redondea al paso: al 0,5 más cercano, hacia arriba en el empate', () => {
    expect(roundTo(19.2, 0.5)).toBe(19);
    expect(roundTo(21.5, 0.5)).toBe(21.5);
    expect(roundTo(15.8, 0.5)).toBe(16);
    expect(roundTo(19.25, 0.5)).toBe(19.5);
    expect(roundTo(19.24, 0.5)).toBe(19);
  });

  it('sin paso devuelve el exacto', () => {
    expect(roundTo(58.123, null)).toBe(58.123);
  });

  it('limpia residuos binarios', () => {
    expect(roundTo(56.25000000000001, null)).toBe(56.25000000000001);
    expect(roundTo(56.25000000000001, 0.5)).toBe(56.5);
    expect(roundTo(0.1 + 0.2, 0.1)).toBe(0.3);
  });
});

describe('parseRoundOption', () => {
  it.each(['exact', 'approx'])('acepta %s', (value) => {
    expect(parseRoundOption(value)).toBe(value);
  });

  // CAL-A5 (v2): la preferencia guardada por la v1 pasa a Aproximado.
  it.each(['1.25', '2.5', '5'])('la preferencia de la v1 %s pasa a approx', (value) => {
    expect(parseRoundOption(value)).toBe('approx');
  });

  it.each([null, '', '3', 'EXACT', '2,5'])('cae en approx con %s', (value) => {
    expect(parseRoundOption(value)).toBe('approx');
  });
});

describe('calculate', () => {
  // CAL-A9 (v2): los ejemplos del autor, en Aproximado.
  it.each([
    [24, 80, 19, 19.2],
    [43, 50, 21.5, 21.5],
    [21, 75, 16, 15.75],
    [72.5, 80, 58, 58],
    [25, 77, 19.5, 19.25],
  ])('Aproximado: %s kg al %s %% → %s (exacto %s) (CAL-A9)', (rmKg, pct, result, exact) => {
    const r = calculate({ rmKg, pct: 80, custom: String(pct), round: 'approx' });
    expect(r.result).toBe(result);
    expect(r.exact).toBeCloseTo(exact, 10);
    expect(r.showExact).toBe(result !== exact);
  });

  it('85 % de 100 kg = 85 en Aproximado, sin exacto aparte', () => {
    const r = calculate({ rmKg: 100, pct: 85, custom: '', round: 'approx' });
    expect(r.result).toBe(85);
    expect(r.showExact).toBe(false);
  });

  it('con "Exacto" nunca muestra el exacto aparte', () => {
    const r = calculate({ rmKg: 72.5, pct: 80, custom: '', round: 'exact' });
    expect(r.result).toBe(58);
    expect(r.showExact).toBe(false);
  });

  it('un % personalizado válido reemplaza al chip y ningún chip queda activo (CAL-A4)', () => {
    const r = calculate({ rmKg: 100, pct: 80, custom: '72,5', round: 'exact' });
    expect(r.activePct).toBe(72.5);
    expect(r.result).toBe(72.5);
    expect(r.customError).toBeNull();
    expect(r.chips.some((chip) => chip.active)).toBe(false);
  });

  it.each(['0', '200.5', 'abc', '-3'])(
    'un %% personalizado inválido (%s) da error y resultado "—"',
    (custom) => {
      const r = calculate({ rmKg: 100, pct: 80, custom, round: 'approx' });
      expect(r.customError).toBe('Ingresá un porcentaje entre 1 y 200');
      expect(r.result).toBeNull();
    },
  );

  it('acepta hasta 200 %', () => {
    expect(calculate({ rmKg: 100, pct: 80, custom: '200', round: 'exact' }).result).toBe(200);
  });

  it('cada chip muestra su peso ya redondeado y el activo es el del pct sin personalizado', () => {
    const r = calculate({ rmKg: 33, pct: 85, custom: '', round: 'approx' });
    expect(r.chips).toEqual([
      { pct: 65, weight: 21.5, active: false },
      { pct: 75, weight: 25, active: false },
      { pct: 80, weight: 26.5, active: false },
      { pct: 85, weight: 28, active: true },
      { pct: 90, weight: 29.5, active: false },
      { pct: 95, weight: 31.5, active: false },
    ]);
  });

  it('sin RM base calcula sobre 0', () => {
    expect(calculate({ rmKg: null, pct: 80, custom: '', round: 'approx' }).result).toBe(0);
  });
});
