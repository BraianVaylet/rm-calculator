import { describe, expect, it } from 'vitest';
import { prepareEntry } from './commands';
import {
  bestEntry,
  buildEntry,
  canRemoveEntry,
  changeFromPrevious,
  entryFormToInput,
  entryToFormValues,
  newRecord,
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

const reps = (id: string, date: string, createdAt: number, value: number | null): RmEntry => ({
  ...entry(id, date, createdAt),
  rmKg: null,
  reps: value,
});

describe('bestEntry (USO-A8)', () => {
  it('es la de mayor valor, aunque no sea la vigente', () => {
    const entries = sortEntries([
      entry('vieja', '2026-01-10', 1, 90),
      entry('mejor', '2026-03-01', 2, 117.5),
      entry('vigente', '2026-12-01', 3, 105),
    ]);
    expect(bestEntry(entries, false)?.id).toBe('mejor');
  });

  it('repetida, la primera vez que se logró', () => {
    const entries = sortEntries([
      entry('b', '2026-03-01', 2, 100),
      entry('a', '2026-01-10', 1, 100),
      entry('c', '2026-03-01', 1, 100),
    ]);
    expect(bestEntry(entries, false)?.id).toBe('a');
  });

  it('en gimnástico compara reps e ignora los registros en kg (EJE-A16)', () => {
    const entries = sortEntries([
      entry('kg', '2026-01-10', 1, 200),
      reps('ocho', '2026-02-10', 2, 8),
      reps('doce', '2026-03-10', 3, 12),
      reps('nada', '2026-04-10', 4, null),
    ]);
    expect(bestEntry(entries, true)?.id).toBe('doce');
  });

  it('sin registros, o sin valores en el modo actual, no hay', () => {
    expect(bestEntry([], false)).toBeNull();
    expect(bestEntry([reps('nada', '2026-04-10', 4, null)], true)).toBeNull();
  });
});

describe('changeFromPrevious (USO-A7, A9)', () => {
  const entries = sortEntries([
    entry('a', '2026-01-10', 1, 100),
    entry('b', '2026-03-01', 2, 117.3),
    entry('c', '2026-12-01', 3, 105),
    entry('d', '2026-12-01', 4, 105),
  ]);

  it.each([
    ['sube', 'b', 17.3],
    ['baja', 'c', -12.3],
    ['mismo día: contra la cargada antes, igual', 'd', 0],
    ['la más vieja no tiene con qué comparar', 'a', null],
    ['un registro que no está', 'x', null],
  ])('%s', (_case, id, expected) => {
    expect(changeFromPrevious(entries, id, false)).toBe(expected);
  });

  it('en gimnástico saltea los registros sin reps y no compara contra kg', () => {
    const mixed = sortEntries([
      entry('kg', '2026-01-10', 1, 60),
      reps('ocho', '2026-02-10', 2, 8),
      reps('nada', '2026-03-10', 3, null),
      reps('doce', '2026-04-10', 4, 12),
    ]);
    expect(changeFromPrevious(mixed, 'doce', true)).toBe(4);
    expect(changeFromPrevious(mixed, 'nada', true)).toBeNull();
    expect(changeFromPrevious(mixed, 'ocho', true)).toBeNull();
  });
});

describe('newRecord (COM-A5)', () => {
  const reps = (id: string, date: string, value: number | null): RmEntry => ({
    ...entry(id, date, 1),
    rmKg: null,
    reps: value,
  });

  it.each<[string, RmEntry[], boolean, ReturnType<typeof newRecord>]>([
    ['la primera', [entry('new', '2026-12-01', 1, 60)], false, { value: 60, gain: null }],
    [
      'supera a todas, con la diferencia contra la mejor y no contra la anterior',
      [
        entry('new', '2026-12-01', 3, 117.3),
        entry('b', '2026-11-01', 2, 90),
        entry('a', '2026-10-01', 1, 100),
      ],
      false,
      { value: 117.3, gain: 17.3 },
    ],
    [
      'sube contra la anterior pero no llega a la mejor',
      [
        entry('new', '2026-12-01', 3, 95),
        entry('b', '2026-11-01', 2, 90),
        entry('a', '2026-10-01', 1, 100),
      ],
      false,
      null,
    ],
    ['igual a la mejor', [entry('new', '2026-12-01', 2), entry('a', '2026-10-01', 1)], false, null],
    [
      'más alta pero vieja: no es la vigente',
      [entry('a', '2026-12-01', 1, 100), entry('new', '2026-10-01', 2, 120)],
      false,
      null,
    ],
    [
      'gimnástico',
      [reps('new', '2026-12-01', 12), reps('a', '2026-10-01', 10)],
      true,
      { value: 12, gain: 2 },
    ],
    ['gimnástico sin reps', [reps('new', '2026-12-01', null)], true, null],
    [
      'las demás no tienen valor en este modo: es la primera',
      [reps('new', '2026-12-01', 12), entry('a', '2026-10-01', 1, 100)],
      true,
      { value: 12, gain: null },
    ],
    ['todavía no está en la lista', [entry('a', '2026-10-01', 1)], false, null],
  ])('%s', (_case, entries, gimnastico, expected) => {
    expect(newRecord(entries, 'new', gimnastico)).toEqual(expected);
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
