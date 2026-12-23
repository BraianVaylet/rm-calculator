import { describe, expect, it } from 'vitest';
import { prepareSerie } from './commands';
import { LIMITS } from './limits';
import {
  canAddSerie,
  newestFirst,
  risenEstimate,
  risenText,
  type Serie,
  serieFormToInput,
  seriesCountText,
  serieText,
} from './series';

let ids = 0;
const serie = (reps: number, kg: number, date = '2026-12-22'): Serie => {
  ids += 1;
  return { id: `s${ids}`, reps, kg, date };
};

// Los criterios de la spec 018 que se ven en pantalla los citan los tests de la pantalla: acá
// solo se nombra la parte que resuelve el dominio.
describe('risenEstimate: el RM estimado que sube (018 tech §4)', () => {
  it('valores de referencia con un RM de 100 kg', () => {
    const estimate = (reps: number, kg: number) => risenEstimate(100, [serie(reps, kg)])?.rmKg;
    expect(estimate(5, 80)).toBeUndefined();
    expect(estimate(3, 90)).toBeUndefined();
    expect(estimate(1, 100.4)).toBeUndefined();
    expect(estimate(1, 100.5)).toBe(100.5);
    expect(estimate(2, 100)).toBe(102.86);
  });

  it('con más de 10 repeticiones la fórmula exagera, así que no cuenta', () => {
    expect(LIMITS.series.estimateReps).toBe(10);
    expect(risenEstimate(100, [serie(10, 90)])?.rmKg).toBe(120.03);
    expect(risenEstimate(100, [serie(11, 90)])).toBeNull();
    expect(risenEstimate(100, [serie(20, 60)])).toBeNull();
  });

  it('de varias vale la que da más, y a igual estimado la última cargada', () => {
    const best = serie(3, 100);
    expect(risenEstimate(100, [serie(2, 100), best, serie(5, 80)])).toEqual({
      rmKg: 105.89,
      serie: best,
    });
    const again = serie(3, 100);
    expect(risenEstimate(100, [best, again])?.serie).toBe(again);
  });

  it('un RM guardado desde la estimación no se avisa a sí mismo, tampoco redondeado', () => {
    expect(risenEstimate(67.51, [serie(5, 60)])).toBeNull();
    expect(risenEstimate(67.5, [serie(5, 60)])).toBeNull();
  });

  it('la diferencia se mide con decimales exactos: 0,5 kg justos alcanzan', () => {
    // En binario, 64,1 − 63,6 da 0,49999999999999.
    expect(risenEstimate(63.6, [serie(1, 64.1)])?.rmKg).toBe(64.1);
    expect(risenEstimate(63.6, [serie(1, 64.09)])).toBeNull();
  });

  it('sin series, sin RM en kg o con un estimado de más de 1000 kg no hay aviso', () => {
    expect(risenEstimate(100, [])).toBeNull();
    expect(risenEstimate(null, [serie(2, 100)])).toBeNull();
    expect(risenEstimate(990, [serie(10, 990)])).toBeNull();
    // Una que se pasa no tapa a otra que sí vale.
    expect(risenEstimate(900, [serie(10, 990), serie(1, 950)])?.rmKg).toBe(950);
  });
});

describe('lista de series', () => {
  it('la última cargada va primera, sin tocar la lista original', () => {
    const [a, b, c] = [serie(5, 80), serie(3, 90), serie(2, 100)];
    const loaded = [a, b, c];
    expect(newestFirst(loaded)).toEqual([c, b, a]);
    expect(loaded).toEqual([a, b, c]);
  });

  it('entran hasta 20 por RM', () => {
    expect(canAddSerie(0)).toBe(true);
    expect(canAddSerie(19)).toBe(true);
    expect(canAddSerie(20)).toBe(false);
  });

  it('«5 × 80 kg», con coma decimal', () => {
    expect(serieText({ reps: 5, kg: 80 })).toBe('5 × 80\u00a0kg');
    expect(serieText({ reps: 1, kg: 82.5 })).toBe('1 × 82,5\u00a0kg');
  });

  it('cuántas hay, en singular y plural', () => {
    expect(seriesCountText(1)).toBe('1 serie');
    expect(seriesCountText(3)).toBe('3 series');
  });
});

describe('serieFormToInput: del texto del formulario a la serie', () => {
  const TODAY = '2026-12-22';

  it('acepta coma o punto en la carga', () => {
    const input = { reps: 5, kg: 82.5, date: TODAY };
    expect(serieFormToInput({ reps: ' 5 ', kg: '82,5' }, TODAY)).toEqual(input);
    expect(serieFormToInput({ reps: '5', kg: '82.5' }, TODAY)).toEqual(input);
  });

  it('lo vacío o ilegible viaja como NaN: el esquema informa los dos campos juntos', () => {
    const nothing = { reps: Number.NaN, kg: Number.NaN, date: TODAY };
    expect(serieFormToInput({ reps: '', kg: '' }, TODAY)).toEqual(nothing);
    expect(serieFormToInput({ reps: '5,5', kg: 'ochenta' }, TODAY)).toEqual(nothing);
    expect(() => prepareSerie(nothing)).toThrow(
      expect.objectContaining({
        fields: {
          reps: ['Ingresá un número entero mayor a 0'],
          kg: ['Ingresá un número mayor a 0'],
        },
      }),
    );
  });
});

it('risenText: el aviso con la serie que lo disparó', () => {
  expect(risenText({ rmKg: 102.86, serie: serie(2, 100) })).toBe(
    'Tu RM estimado subió a 102,86\u00a0kg por tu serie de 2 × 100\u00a0kg.',
  );
});
