import { describe, expect, it } from 'vitest';
import { prepareCreate, prepareEntry, prepareMeta, prepareName } from './commands';

describe('prepareCreate', () => {
  it('normaliza el alta y aplica el modo al primer registro', () => {
    expect(
      prepareCreate({
        name: ' Muscle-up ',
        gimnastico: true,
        observacion: '',
        dolor: false,
        entry: { rmKg: 50, reps: 12, date: '2026-06-10', comment: ' ' },
      }),
    ).toEqual({
      exercise: { name: 'Muscle-up', gimnastico: true, observacion: null, dolor: false },
      entry: { rmKg: null, reps: 12, date: '2026-06-10', comment: null },
    });
  });

  it('los errores del registro llevan el prefijo entry., vengan del esquema o del modo', () => {
    const base = { name: 'Clean', gimnastico: false, observacion: null, dolor: false };
    expect(() => prepareCreate({ ...base, entry: { date: '2026-06-10' } })).toThrow(
      expect.objectContaining({
        code: 'VALIDATION',
        fields: { 'entry.rmKg': ['Ingresá un número mayor a 0'] },
      }),
    );
    expect(() => prepareCreate({ ...base, entry: { rmKg: 1, date: 'x' } })).toThrow(
      expect.objectContaining({ fields: { 'entry.date': ['Formato de fecha inválido'] } }),
    );
  });
});

describe('prepareEntry', () => {
  it('valida y aplica el modo', () => {
    expect(prepareEntry(false, { rmKg: 72.5, reps: 3, date: '2026-06-10' })).toEqual({
      rmKg: 72.5,
      reps: null,
      date: '2026-06-10',
      comment: null,
    });
    expect(() => prepareEntry(false, { date: '2026-06-10' })).toThrow(
      expect.objectContaining({
        code: 'VALIDATION',
        fields: { rmKg: ['Ingresá un número mayor a 0'] },
      }),
    );
  });
});

describe('prepareName y prepareMeta', () => {
  it('recortan y validan como VALIDATION', () => {
    expect(prepareName('  Snatch ')).toBe('Snatch');
    expect(() => prepareName(' ')).toThrow(
      expect.objectContaining({ code: 'VALIDATION', fields: { name: ['Ingresá un nombre'] } }),
    );
    expect(prepareMeta({ gimnastico: false, observacion: ' x ', dolor: true })).toEqual({
      gimnastico: false,
      observacion: 'x',
      dolor: true,
    });
  });
});
