import { describe, expect, it } from 'vitest';
import {
  exerciseFormToInput,
  type NewExerciseForm,
  prepareCatalogInput,
  prepareCatalogUpdate,
  prepareCreate,
  prepareEntry,
  prepareMeta,
  prepareName,
} from './commands';
import { AppError } from './errors';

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

describe('exerciseFormToInput (EJE-A10)', () => {
  const form = (patch: Partial<NewExerciseForm> = {}, entry = {}): NewExerciseForm => ({
    name: 'Clean',
    gimnastico: false,
    observacion: '',
    dolor: false,
    ...patch,
    entry: { rm: '', reps: '', date: '2026-12-12', comment: '', ...entry },
  });
  const fieldsOf = (value: NewExerciseForm) => {
    try {
      prepareCreate(exerciseFormToInput(value));
    } catch (error) {
      if (error instanceof AppError) return error.fields;
      throw error;
    }
    return undefined;
  };

  it('acepta coma decimal en el RM', () => {
    expect(prepareCreate(exerciseFormToInput(form({}, { rm: '72,5' }))).entry.rmKg).toBe(72.5);
  });

  it('nombre y RM vacíos dan los dos errores en la misma pasada', () => {
    expect(fieldsOf(form({ name: '  ' }))).toEqual({
      name: ['Ingresá un nombre'],
      'entry.rmKg': ['Ingresá un número mayor a 0'],
    });
  });

  it('un RM ilegible pide un número mayor a 0', () => {
    expect(fieldsOf(form({}, { rm: 'abc' }))).toEqual({
      'entry.rmKg': ['Ingresá un número mayor a 0'],
    });
  });

  it('en gimnástico las reps vacías son válidas y el RM tipeado se descarta', () => {
    const { entry } = prepareCreate(exerciseFormToInput(form({ gimnastico: true }, { rm: '80' })));
    expect(entry).toMatchObject({ rmKg: null, reps: null });
  });

  it.each(['2,5', 'abc', '0'])('en gimnástico, reps «%s» piden un entero mayor a 0', (reps) => {
    expect(fieldsOf(form({ gimnastico: true }, { reps }))).toEqual({
      'entry.reps': ['Ingresá un número entero mayor a 0'],
    });
  });

  it('pasa observación, dolor, fecha y comentario', () => {
    const result = prepareCreate(
      exerciseFormToInput(
        form({ observacion: ' rodilla ', dolor: true }, { rm: '100', comment: ' cinturón ' }),
      ),
    );
    expect(result.exercise).toMatchObject({ observacion: 'rodilla', dolor: true });
    expect(result.entry).toEqual({
      rmKg: 100,
      reps: null,
      date: '2026-12-12',
      comment: 'cinturón',
    });
  });
});

describe('prepareCatalogInput y prepareCatalogUpdate (009, DATA-9)', () => {
  it('el alta recorta, valida y no acepta dolor ni registro', () => {
    expect(prepareCatalogInput({ name: ' Back SQ ', gimnastico: false, observacion: ' ' })).toEqual(
      { name: 'Back SQ', gimnastico: false, observacion: null },
    );
    expect(() => prepareCatalogInput({ name: '', gimnastico: false, observacion: null })).toThrow(
      expect.objectContaining({ code: 'VALIDATION', fields: { name: ['Ingresá un nombre'] } }),
    );
    expect(() =>
      prepareCatalogInput({
        name: 'Snatch',
        gimnastico: false,
        observacion: null,
        dolor: true,
      } as never),
    ).toThrow(expect.objectContaining({ code: 'VALIDATION' }));
  });

  it('la modificación valida solo lo que trae', () => {
    expect(prepareCatalogUpdate({ name: ' Snatch ' })).toEqual({ name: 'Snatch' });
    expect(prepareCatalogUpdate({ observacion: '' })).toEqual({ observacion: null });
    expect(() => prepareCatalogUpdate({ name: 'a'.repeat(61) })).toThrow(
      expect.objectContaining({ code: 'VALIDATION' }),
    );
  });
});
