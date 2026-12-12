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
  it('chips 65–95, 80 % y redondeo 2,5 por defecto (CAL-A3, A5)', () => {
    expect(PRESET_PCTS).toEqual([65, 75, 80, 85, 90, 95]);
    expect(DEFAULT_PCT).toBe(80);
    expect(ROUND_OPTIONS).toEqual(['exact', '1.25', '2.5', '5']);
    expect(DEFAULT_ROUND).toBe('2.5');
  });
});

describe('percentWeight y roundTo (CAL-A9)', () => {
  it('85 % de 100 kg = 85', () => {
    expect(percentWeight(100, 85)).toBe(85);
  });

  it('redondea al paso elegido', () => {
    expect(roundTo(58, 2.5)).toBe(57.5);
    expect(roundTo(58, 5)).toBe(60);
    expect(roundTo(58.3, 1.25)).toBe(58.75);
  });

  it('sin paso devuelve el exacto', () => {
    expect(roundTo(58.123, null)).toBe(58.123);
  });

  it('limpia residuos binarios', () => {
    expect(roundTo(56.25000000000001, 1.25)).toBe(56.25);
    expect(roundTo(0.1 + 0.2, 0.1)).toBe(0.3);
  });
});

describe('parseRoundOption', () => {
  it.each(['exact', '1.25', '2.5', '5'])('acepta %s', (value) => {
    expect(parseRoundOption(value)).toBe(value);
  });

  it.each([null, '', '3', 'EXACT', '2,5'])('cae en 2.5 con %s', (value) => {
    expect(parseRoundOption(value)).toBe('2.5');
  });
});

describe('calculate', () => {
  it('80 % de 72,5 con redondeo 2,5 = 57,5 y muestra el exacto 58 (CAL-A9)', () => {
    const r = calculate({ rmKg: 72.5, pct: 80, custom: '', round: '2.5' });
    expect(r.activePct).toBe(80);
    expect(r.result).toBe(57.5);
    expect(r.exact).toBe(58);
    expect(r.showExact).toBe(true);
  });

  it('no muestra el exacto si el redondeo no lo cambió', () => {
    const r = calculate({ rmKg: 100, pct: 85, custom: '', round: '2.5' });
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
      const r = calculate({ rmKg: 100, pct: 80, custom, round: '2.5' });
      expect(r.customError).toBe('Ingresá un porcentaje entre 1 y 200');
      expect(r.result).toBeNull();
    },
  );

  it('acepta hasta 200 %', () => {
    expect(calculate({ rmKg: 100, pct: 80, custom: '200', round: 'exact' }).result).toBe(200);
  });

  it('cada chip muestra su peso ya redondeado y el activo es el del pct sin personalizado', () => {
    const r = calculate({ rmKg: 100, pct: 85, custom: '', round: '5' });
    expect(r.chips).toEqual([
      { pct: 65, weight: 65, active: false },
      { pct: 75, weight: 75, active: false },
      { pct: 80, weight: 80, active: false },
      { pct: 85, weight: 85, active: true },
      { pct: 90, weight: 90, active: false },
      { pct: 95, weight: 95, active: false },
    ]);
  });

  it('sin RM base calcula sobre 0', () => {
    expect(calculate({ rmKg: null, pct: 80, custom: '', round: '2.5' }).result).toBe(0);
  });
});
