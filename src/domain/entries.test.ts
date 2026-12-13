import { describe, expect, it } from 'vitest';
import { prepareEntry } from './commands';
import {
  buildEntry,
  canRemoveEntry,
  entryFormToInput,
  entryToFormValues,
  pickCurrent,
  sortEntries,
} from './entries';
import { AppError } from './errors';
import type { RmEntry } from './models';

const entry = (id: string, date: string, createdAt: number, rmKg = 100): RmEntry => ({
  id,
  rmKg,
  reps: null,
  date,
  comment: null,
  createdAt,
});

function thrownBy(fn: () => unknown): AppError {
  try {
    fn();
  } catch (error) {
    if (error instanceof AppError) return error;
    throw error;
  }
  throw new Error('no lanzó');
}

describe('sortEntries', () => {
  it('ordena por fecha descendente y, a igual fecha, el último cargado primero (REG-A6)', () => {
    const entries = [
      entry('a', '2026-01-10', 1),
      entry('b', '2026-03-01', 2),
      entry('c', '2026-01-10', 5),
    ];
    expect(sortEntries(entries).map((e) => e.id)).toEqual(['b', 'c', 'a']);
  });

  it('no muta la lista recibida', () => {
    const entries = [entry('a', '2026-01-01', 1), entry('b', '2026-02-01', 2)];
    sortEntries(entries);
    expect(entries.map((e) => e.id)).toEqual(['a', 'b']);
  });
});

describe('pickCurrent', () => {
  it('toma el primero del orden como vigente', () => {
    expect(pickCurrent([entry('a', '2026-01-10', 1, 90), entry('b', '2026-01-10', 2, 95)])).toEqual(
      { rmKg: 95, reps: null, date: '2026-01-10' },
    );
  });

  it('un registro más viejo no cambia la vigente (REG-A7)', () => {
    const vigente = entry('v', '2026-05-01', 1, 100);
    const viejo = entry('o', '2025-12-01', 9, 120);
    expect(pickCurrent([vigente, viejo])?.rmKg).toBe(100);
  });

  it('sin registros no hay vigente', () => {
    expect(pickCurrent([])).toBeNull();
  });
});

describe('buildEntry', () => {
  it('en modo común guarda kg y descarta reps (REG-A5)', () => {
    expect(
      buildEntry(false, { rmKg: 80, reps: 5, date: '2026-06-10', comment: 'con cinturón' }),
    ).toEqual({ rmKg: 80, reps: null, date: '2026-06-10', comment: 'con cinturón' });
  });

  it('en modo gimnástico guarda reps y descarta kg (REG-A5)', () => {
    expect(buildEntry(true, { rmKg: 80, reps: 12, date: '2026-06-10', comment: null })).toEqual({
      rmKg: null,
      reps: 12,
      date: '2026-06-10',
      comment: null,
    });
  });

  it('en modo gimnástico las reps son opcionales', () => {
    expect(
      buildEntry(true, { rmKg: null, reps: null, date: '2026-06-10', comment: null }).reps,
    ).toBeNull();
  });

  it('en modo común sin kg es un error de validación en rmKg', () => {
    const error = thrownBy(() =>
      buildEntry(false, { rmKg: null, reps: null, date: '2026-06-10', comment: null }),
    );
    expect(error.code).toBe('VALIDATION');
    expect(error.fields).toEqual({ rmKg: ['Ingresá un número mayor a 0'] });
  });

  it('comentario vacío se guarda como null', () => {
    expect(
      buildEntry(false, { rmKg: 80, reps: null, date: '2026-06-10', comment: '' }).comment,
    ).toBeNull();
  });
});

describe('canRemoveEntry', () => {
  it('no se puede borrar el único registro (REG-A14)', () => {
    expect(canRemoveEntry(1)).toBe(false);
    expect(canRemoveEntry(2)).toBe(true);
  });
});

describe('entryFormToInput (REG-A1, A4)', () => {
  const values = { rm: '', reps: '', date: '2026-06-10', comment: '  ' };
  const fieldsOf = (gimnastico: boolean, form: typeof values) =>
    thrownBy(() => prepareEntry(gimnastico, entryFormToInput(gimnastico, form))).fields;

  it('modo común: acepta coma decimal y recorta el comentario', () => {
    expect(
      prepareEntry(
        false,
        entryFormToInput(false, { ...values, rm: '72,5', comment: ' sin dolor ' }),
      ),
    ).toEqual({ rmKg: 72.5, reps: null, date: '2026-06-10', comment: 'sin dolor' });
  });

  it('modo común: RM vacío y fecha inválida dan los dos errores en la misma pasada', () => {
    expect(fieldsOf(false, { ...values, date: '' })).toEqual({
      rmKg: ['Ingresá un número mayor a 0'],
      date: ['Formato de fecha inválido'],
    });
  });

  it.each(['0', '-3', 'abc'])('modo común: RM «%s» pide un número mayor a 0', (rm) => {
    expect(fieldsOf(false, { ...values, rm })).toEqual({ rmKg: ['Ingresá un número mayor a 0'] });
  });

  it('modo gimnástico: reps vacías son válidas y el kg tipeado se descarta', () => {
    expect(prepareEntry(true, entryFormToInput(true, { ...values, rm: 'basura' }))).toEqual({
      rmKg: null,
      reps: null,
      date: '2026-06-10',
      comment: null,
    });
  });

  it.each(['2,5', '2.5', 'abc', '0'])(
    'modo gimnástico: reps «%s» piden un entero mayor a 0',
    (reps) => {
      expect(fieldsOf(true, { ...values, reps })).toEqual({
        reps: ['Ingresá un número entero mayor a 0'],
      });
    },
  );
});

describe('entryToFormValues (REG-A12)', () => {
  it('RM con coma y sin separador de miles; ida y vuelta sin pérdida', () => {
    for (const rmKg of [72.5, 1000, 0.5, 137.25]) {
      const values = entryToFormValues({ rmKg, reps: null, date: '2026-12-10', comment: null });
      expect(values.rm).not.toMatch(/\./);
      expect(entryFormToInput(false, values).rmKg).toBe(rmKg);
    }
    expect(
      entryToFormValues({ rmKg: 72.5, reps: null, date: '2026-12-10', comment: null }).rm,
    ).toBe('72,5');
    expect(
      entryToFormValues({ rmKg: 1000, reps: null, date: '2026-12-10', comment: null }).rm,
    ).toBe('1000');
  });

  it('reps, vacíos, fecha y comentario', () => {
    expect(entryToFormValues({ rmKg: null, reps: 12, date: '2026-12-10', comment: 'ok' })).toEqual({
      rm: '',
      reps: '12',
      date: '2026-12-10',
      comment: 'ok',
    });
    expect(
      entryToFormValues({ rmKg: null, reps: null, date: '2026-01-02', comment: null }),
    ).toEqual({
      rm: '',
      reps: '',
      date: '2026-01-02',
      comment: '',
    });
  });
});
