import { describe, expect, it } from 'vitest';
import {
  DEFAULT_EXERCISES,
  DEFAULT_SORT,
  filterByQuery,
  isNew,
  matchesQuery,
  mergeExercises,
  parseSortOption,
  SORT_OPTIONS,
  slugify,
  sortByName,
  sortExercises,
  splitByMark,
  toListItem,
} from './exercises';
import type { DatedCatalogItem, Exercise, ExerciseListItem } from './models';

/** Fila de la Home con lo mínimo; el resto, por parámetro. */
function row(name: string, extra: Partial<ExerciseListItem> = {}): ExerciseListItem {
  return {
    id: name,
    name,
    gimnastico: false,
    observacion: null,
    dolor: false,
    currentRm: null,
    currentReps: null,
    source: 'own',
    orphaned: false,
    addedAt: null,
    ...extra,
  };
}

const names = (items: readonly { name: string }[]) => items.map((i) => i.name);

describe('DEFAULT_EXERCISES (009 tech §3)', () => {
  it('son los 11 ejercicios base del catálogo, en orden', () => {
    expect([...DEFAULT_EXERCISES]).toEqual([
      'Back SQ',
      'Front SQ',
      'Snatch',
      'Clean',
      'Split Jerk',
      'DL',
      'Push Press',
      'Press Militar',
      'Floor Press',
      'Hip Thrust',
      'Thruster',
    ]);
  });

  it('expone el catálogo como lista inmutable', () => {
    expect(Object.isFrozen(DEFAULT_EXERCISES)).toBe(true);
  });
});

describe('sortByName', () => {
  it('ordena sin distinguir mayúsculas (EJE-A4)', () => {
    const items = [{ name: 'snatch' }, { name: 'Back SQ' }, { name: 'clean' }];
    expect(sortByName(items).map((i) => i.name)).toEqual(['Back SQ', 'clean', 'snatch']);
  });

  it('ignora acentos al comparar', () => {
    const items = [{ name: 'Remo' }, { name: 'Árbol' }, { name: 'abdominales' }];
    expect(sortByName(items).map((i) => i.name)).toEqual(['abdominales', 'Árbol', 'Remo']);
  });

  it('no muta la lista recibida', () => {
    const items = [{ name: 'b' }, { name: 'a' }];
    sortByName(items);
    expect(items.map((i) => i.name)).toEqual(['b', 'a']);
  });
});

describe('toListItem', () => {
  const base: Exercise = {
    id: 'e1',
    name: 'Snatch',
    gimnastico: false,
    observacion: null,
    dolor: false,
    current: null,
  };

  it('expone el RM vigente solo si tiene kg', () => {
    const item = toListItem({ ...base, current: { rmKg: 60, reps: null, date: '2026-06-10' } });
    expect(item.currentRm).toEqual({ rmKg: 60, date: '2026-06-10' });
    expect(item.currentReps).toBeNull();
  });

  it('expone las reps vigentes solo si tiene reps', () => {
    const item = toListItem({
      ...base,
      gimnastico: true,
      current: { rmKg: null, reps: 12, date: '2026-06-10' },
    });
    expect(item.currentRm).toBeNull();
    expect(item.currentReps).toEqual({ reps: 12, date: '2026-06-10' });
  });

  it('sin registro vigente no muestra ninguno', () => {
    expect(toListItem(base)).toEqual({
      id: 'e1',
      name: 'Snatch',
      gimnastico: false,
      observacion: null,
      dolor: false,
      currentRm: null,
      currentReps: null,
      source: 'own',
      orphaned: false,
      addedAt: null,
    });
  });
});

describe('mergeExercises (009 tech §3, DATA-10)', () => {
  const cat = (
    id: string,
    name: string,
    extra: Partial<DatedCatalogItem> = {},
  ): DatedCatalogItem => ({
    id,
    name,
    gimnastico: false,
    observacion: null,
    deleted: false,
    createdAt: 1000,
    ...extra,
  });
  const own: Exercise = {
    id: 'mio',
    name: 'Curl',
    gimnastico: false,
    observacion: 'Con barra',
    dolor: true,
    current: { rmKg: 30, reps: null, date: '2026-05-01' },
  };

  it('un ejercicio del catálogo sin marcas aparece sin vigente y sin dolor', () => {
    const [item] = mergeExercises(
      [cat('back-sq', 'Back SQ', { observacion: 'Barra alta' })],
      [],
      [],
    );
    expect(item).toEqual({
      id: 'back-sq',
      name: 'Back SQ',
      gimnastico: false,
      observacion: 'Barra alta',
      dolor: false,
      currentRm: null,
      currentReps: null,
      source: 'catalog',
      orphaned: false,
      addedAt: 1000,
    });
  });

  it('el vigente sale del vínculo del atleta; nombre y modo, del catálogo', () => {
    const [item] = mergeExercises(
      [cat('dominadas', 'Dominadas', { gimnastico: true })],
      [],
      [{ id: 'dominadas', current: { rmKg: null, reps: 12, date: '2026-06-01' } }],
    );
    expect(item).toMatchObject({
      name: 'Dominadas',
      gimnastico: true,
      currentReps: { reps: 12, date: '2026-06-01' },
      source: 'catalog',
      orphaned: false,
    });
  });

  it('borrado por el profe: sin marcas no aparece; con marcas queda huérfano', () => {
    const items = mergeExercises(
      [cat('snatch', 'Snatch', { deleted: true }), cat('clean', 'Clean', { deleted: true })],
      [],
      [{ id: 'clean', current: { rmKg: 80, reps: null, date: '2026-04-01' } }],
    );
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      id: 'clean',
      orphaned: true,
      currentRm: { rmKg: 80, date: '2026-04-01' },
    });
  });

  it('USO-A11: lleva la fecha de alta en el catálogo; en un propio no hay', () => {
    const items = mergeExercises(
      [cat('a', 'A', { createdAt: 5000 }), cat('b', 'B', { createdAt: null })],
      [own],
      [],
    );
    expect(items.map((i) => [i.name, i.addedAt])).toEqual([
      ['A', 5000],
      ['B', null],
      ['Curl', null],
    ]);
  });

  it('un vínculo sin documento del catálogo se omite', () => {
    expect(mergeExercises([], [], [{ id: 'fantasma', current: null }])).toEqual([]);
  });

  it('propios y del catálogo en una sola lista por nombre, aunque se repita el nombre', () => {
    const items = mergeExercises([cat('thruster', 'Thruster'), cat('curl', 'Curl')], [own], []);
    expect(items.map((i) => [i.name, i.source])).toEqual([
      ['Curl', 'catalog'],
      ['Curl', 'own'],
      ['Thruster', 'catalog'],
    ]);
    expect(items[1]).toMatchObject({ id: 'mio', dolor: true, orphaned: false });
  });
});

describe('filterByQuery (DOM-10)', () => {
  const items = [
    row('Back SQ'),
    row('Front SQ'),
    row('Snatch'),
    row('Traccion'),
    row('Ñandú pull'),
  ];

  it('vacío o solo espacios devuelve la lista entera', () => {
    expect(names(filterByQuery(items, ''))).toEqual(names(items));
    expect(names(filterByQuery(items, '   '))).toEqual(names(items));
  });

  it('«sq» encuentra «Back SQ» y «Front SQ», por parte del nombre', () => {
    expect(names(filterByQuery(items, 'sq'))).toEqual(['Back SQ', 'Front SQ']);
  });

  it('sin distinguir mayúsculas ni acentos: «tracción» encuentra «Traccion»', () => {
    expect(names(filterByQuery(items, 'TRACCIÓN'))).toEqual(['Traccion']);
    expect(names(filterByQuery(items, 'nandu'))).toEqual(['Ñandú pull']);
  });

  it('ignora espacios en los extremos de la búsqueda', () => {
    expect(names(filterByQuery(items, '  snat '))).toEqual(['Snatch']);
  });

  it('sin coincidencias devuelve vacío', () => {
    expect(filterByQuery(items, 'muscle')).toEqual([]);
  });
});

describe('sortExercises (DOM-10)', () => {
  const rm = (rmKg: number, date: string) => ({ currentRm: { rmKg, date } });
  const reps = (n: number, date: string) => ({ gimnastico: true, currentReps: { reps: n, date } });
  const items = [
    row('snatch', rm(60, '2026-03-01')),
    row('Back SQ', rm(120, '2026-01-10')),
    row('Dominadas', reps(12, '2026-05-01')),
    row('Clean', rm(60, '2026-05-01')),
    row('Muscle-up', { gimnastico: true }),
    row('Fondos', reps(20, '2026-02-01')),
    row('Thruster'),
    // 15 kg < 20 reps: si el grupo no pesa, Fondos pasaría adelante de Curl.
    row('Curl', rm(15, '2026-04-01')),
  ];

  it('nombre: alfabético sin mayúsculas ni acentos (EJE-A4)', () => {
    expect(names(sortExercises(items, 'name'))).toEqual([
      'Back SQ',
      'Clean',
      'Curl',
      'Dominadas',
      'Fondos',
      'Muscle-up',
      'snatch',
      'Thruster',
    ]);
  });

  it('carga: kg de mayor a menor, después gimnásticos por reps, al final sin marca; empates por nombre', () => {
    expect(names(sortExercises(items, 'load'))).toEqual([
      'Back SQ',
      'Clean',
      'snatch',
      'Curl',
      'Fondos',
      'Dominadas',
      'Muscle-up',
      'Thruster',
    ]);
  });

  it('última actualización: fecha de la marca vigente, más nueva primero; sin marca al final; empates por nombre', () => {
    expect(names(sortExercises(items, 'updated'))).toEqual([
      'Clean',
      'Dominadas',
      'Curl',
      'snatch',
      'Fondos',
      'Back SQ',
      'Muscle-up',
      'Thruster',
    ]);
  });

  it('COM-A18: sin marca primero y después el resto, cada grupo por nombre', () => {
    expect(names(sortExercises(items, 'unmarked'))).toEqual([
      'Muscle-up',
      'Thruster',
      'Back SQ',
      'Clean',
      'Curl',
      'Dominadas',
      'Fondos',
      'snatch',
    ]);
  });

  it('usa la marca que muestra la fila: un gimnástico con kg viejos cuenta por reps', () => {
    const mixed = [
      row('Anillas', { gimnastico: true, currentRm: { rmKg: 200, date: '2026-09-09' } }),
      row('Remo', rm(50, '2026-01-01')),
    ];
    expect(names(sortExercises(mixed, 'load'))).toEqual(['Remo', 'Anillas']);
    expect(names(sortExercises(mixed, 'updated'))).toEqual(['Remo', 'Anillas']);
  });

  it('no muta la lista recibida', () => {
    const copy = [...items];
    sortExercises(items, 'load');
    expect(items).toEqual(copy);
  });
});

describe('isNew (USO-A11)', () => {
  const ACCOUNT = 1000;
  const added = row('Snatch', { source: 'catalog', addedAt: 2000 });

  it.each<[string, Partial<ExerciseListItem>, number | null, boolean]>([
    ['del catálogo, sin marca y posterior a la cuenta', {}, ACCOUNT, true],
    ['anterior a la cuenta', { addedAt: 500 }, ACCOUNT, false],
    ['del mismo instante que la cuenta', { addedAt: ACCOUNT }, ACCOUNT, false],
    ['con marca en kg', { currentRm: { rmKg: 60, date: '2026-12-01' } }, ACCOUNT, false],
    [
      'gimnástico con marca en reps',
      { gimnastico: true, currentReps: { reps: 8, date: '2026-12-01' } },
      ACCOUNT,
      false,
    ],
    [
      'pasó a gimnástico y la marca quedó en kg',
      { gimnastico: true, currentRm: { rmKg: 60, date: '2026-12-01' } },
      ACCOUNT,
      false,
    ],
    ['propio', { source: 'own' }, ACCOUNT, false],
    ['borrado por el profe', { orphaned: true }, ACCOUNT, false],
    ['sin fecha de alta', { addedAt: null }, ACCOUNT, false],
    ['sin fecha de la cuenta', {}, null, false],
  ])('%s → %s', (_case, extra, accountCreatedAt, expected) => {
    expect(isNew({ ...added, ...extra }, accountCreatedAt)).toBe(expected);
  });
});

describe('splitByMark (USO-A10)', () => {
  it('separa con marca y sin marca sin cambiar el orden de cada grupo', () => {
    const items = [
      row('Thruster'),
      row('Snatch', { currentRm: { rmKg: 60, date: '2026-01-01' } }),
      row('Clean'),
      row('Back SQ', { currentRm: { rmKg: 100, date: '2026-01-01' } }),
    ];
    const { marked, unmarked } = splitByMark(items);
    expect(names(marked)).toEqual(['Snatch', 'Back SQ']);
    expect(names(unmarked)).toEqual(['Thruster', 'Clean']);
  });

  it('cuenta la marca del modo actual: un gimnástico con kg viejos va sin marca (EJE-A16)', () => {
    const item = row('Anillas', {
      gimnastico: true,
      currentRm: { rmKg: 60, date: '2026-01-01' },
    });
    expect(splitByMark([item])).toEqual({ marked: [], unmarked: [item] });
  });
});

describe('preferencia de orden (DOM-10)', () => {
  it('opciones y default', () => {
    expect(SORT_OPTIONS).toEqual(['name', 'load', 'updated', 'unmarked']);
    expect(DEFAULT_SORT).toBe('name');
  });

  it.each([
    ['load', 'load'],
    ['updated', 'updated'],
    ['unmarked', 'unmarked'],
    ['name', 'name'],
    [null, 'name'],
    ['', 'name'],
    ['date', 'name'],
    ['LOAD', 'name'],
  ])('parseSortOption(%s) → %s', (value, expected) => {
    expect(parseSortOption(value)).toBe(expected);
  });
});

describe('slugify (009 tech §3)', () => {
  it.each([
    ['Back SQ', 'back-sq'],
    ['Press Militar', 'press-militar'],
    ['  Split  Jerk ', 'split-jerk'],
    ['Tracción en barra', 'traccion-en-barra'],
    ['Ñandú', 'nandu'],
    ['Clean & Jerk', 'clean-jerk'],
    ['DL', 'dl'],
  ])('%s → %s', (name, slug) => {
    expect(slugify(name)).toBe(slug);
  });

  it('los 11 ejercicios precargados dan ids distintos', () => {
    expect(new Set(DEFAULT_EXERCISES.map(slugify)).size).toBe(DEFAULT_EXERCISES.length);
  });
});

describe('matchesQuery (ATL-A2)', () => {
  it('ATL-A2: ignora acentos y mayúsculas', () => {
    expect(matchesQuery('Ana', 'ána')).toBe(true);
    expect(matchesQuery('Beto', 'an')).toBe(false);
  });

  it('ATL-A2: texto vacío o solo espacios coincide con todo', () => {
    expect(matchesQuery('Ana', '')).toBe(true);
    expect(matchesQuery('Ana', '   ')).toBe(true);
  });
});
