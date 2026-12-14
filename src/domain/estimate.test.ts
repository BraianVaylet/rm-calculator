import { describe, expect, it } from 'vitest';
import { AppError } from './errors';
import { estimateComment, estimateRm, estimateState } from './estimate';
import { LIMITS } from './limits';

describe('estimateRm (EST-A6, Brzycki)', () => {
  it('EST-A6: valores de referencia', () => {
    expect(estimateRm(100, 1)).toBe(100);
    expect(estimateRm(100, 5)).toBeCloseTo(112.51125, 5);
    expect(estimateRm(60, 10)).toBeCloseTo(80.02134, 5);
  });
});

describe('estimateRm fuera de límites (EST-A3, DEC-5)', () => {
  const invalid = (kg: number, reps: number) => () => estimateRm(kg, reps);

  it('repeticiones fuera de 1–20 o no enteras → error, nunca divide', () => {
    for (const reps of [0, 21, 37, 38, 2.5, -1, Number.NaN]) {
      expect(invalid(100, reps)).toThrow(
        expect.objectContaining({
          code: 'VALIDATION',
          fields: { reps: ['Ingresá un número entero entre 1 y 20'] },
        }),
      );
    }
  });

  it('peso ≤ 0, > 1000 o no numérico → error con el texto de la spec', () => {
    for (const kg of [0, -5, 1000.01, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(invalid(kg, 5)).toThrow(
        expect.objectContaining({
          code: 'VALIDATION',
          fields: { kg: ['Ingresá un número mayor a 0'] },
        }),
      );
    }
  });

  it('los extremos válidos calculan', () => {
    expect(estimateRm(1000, 1)).toBe(1000);
    expect(estimateRm(0.5, 20)).toBeGreaterThan(0.5);
    expect(() => estimateRm(100, 20)).not.toThrow(AppError);
  });
});

describe('estimateState (EST-A2, EST-A3)', () => {
  const KG = 'Ingresá un número mayor a 0';
  const REPS = 'Ingresá un número entero entre 1 y 20';

  it('EST-A3: con los dos datos válidos da el RM redondeado a 2 decimales', () => {
    expect(estimateState('100', '5')).toEqual({
      kg: 100,
      reps: 5,
      errors: {},
      result: 112.51,
      canSave: true,
    });
    expect(estimateState('60', '10').result).toBe(80.02);
    // 102,8595… redondea hacia arriba, no trunca.
    expect(estimateState('100', '2').result).toBe(102.86);
  });

  it('EST-A2: el peso acepta coma o punto', () => {
    expect(estimateState('72,5', '1').result).toBe(72.5);
    expect(estimateState(' 72.5 ', '1').result).toBe(72.5);
  });

  it('EST-A3: campos vacíos → sin error y sin resultado', () => {
    expect(estimateState('', '')).toEqual({
      kg: null,
      reps: null,
      errors: {},
      result: null,
      canSave: false,
    });
    expect(estimateState('100', '  ')).toMatchObject({ kg: 100, errors: {}, result: null });
    expect(estimateState('', '5')).toMatchObject({ reps: 5, errors: {}, result: null });
  });

  it('EST-A3: peso inválido o fuera de (0, 1000] → error del peso y sin resultado', () => {
    for (const kg of ['0', '-5', '1000,01', 'abc', '1e400']) {
      expect(estimateState(kg, '5')).toMatchObject({
        kg: null,
        errors: { kg: KG },
        result: null,
        canSave: false,
      });
    }
    expect(estimateState('1000', '1')).toMatchObject({ errors: {}, result: 1000 });
  });

  it('EST-A3: repeticiones no enteras o fuera de 1–20 → error de repeticiones', () => {
    for (const reps of ['0', '21', '2,5', '2.5', '5.0', '3a', '-1', 'cinco']) {
      expect(estimateState('100', reps)).toMatchObject({
        reps: null,
        errors: { reps: REPS },
        result: null,
        canSave: false,
      });
    }
    expect(estimateState('100', '20').errors).toEqual({});
    expect(estimateState('100', ' 1 ').result).toBe(100);
  });

  it('los dos errores a la vez', () => {
    expect(estimateState('0', '21').errors).toEqual({ kg: KG, reps: REPS });
  });

  it('canSave solo si el resultado entra en el límite de rmKg', () => {
    expect(estimateState('990', '10')).toMatchObject({ canSave: false });
    expect(estimateState('990', '10').result).toBeGreaterThan(1000);
    expect(estimateState('1000', '1').canSave).toBe(true);
  });
});

describe('estimateComment (EST-A5)', () => {
  it('EST-A5: arma el comentario con el peso en es-AR', () => {
    expect(estimateComment(72.5, 5)).toBe('Estimado con 72,5 kg × 5 reps');
    expect(estimateComment(100, 1)).toBe('Estimado con 100 kg × 1 reps');
  });

  it('entra siempre en el límite del comentario', () => {
    expect(estimateComment(999.99, 20).length).toBeLessThanOrEqual(LIMITS.comment.max);
  });
});
