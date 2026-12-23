import { describe, expect, it } from 'vitest';
import {
  ATHLETE_SORTS,
  buildAthleteExercises,
  filterAthletes,
  isStaleMark,
  listActiveAthletes,
  parseAthleteSort,
  sortAthletes,
  summarizeAthletes,
  summarizeByExercise,
} from './athletes';
import type { RmEntry } from './models';

// MEJ-A10, MEJ-A13: lo que ve el profe en «Atletas». Pura: el adaptador solo trae los
// documentos.

let next = 0;
function entry(
  uid: string,
  exerciseId: string,
  date: string,
  value: { rmKg?: number; reps?: number },
): RmEntry & { uid: string; exerciseId: string } {
  next += 1;
  return {
    uid,
    exerciseId,
    id: `e${next}`,
    rmKg: value.rmKg ?? null,
    reps: value.reps ?? null,
    date,
    comment: null,
    createdAt: next,
  };
}

const ids = (entries: readonly RmEntry[]) => entries.map((e) => e.date);

// MEJ-A13: la lista se arma sin leer registros: «activo» sale del `current` de cada
// ejercicio en su modo (kg en común, reps en gimnástico).
type ListSources = Parameters<typeof summarizeAthletes>[0];

const kg = (rmKg: number) => ({ rmKg, reps: null, date: '2026-11-01' });
const reps = (n: number) => ({ rmKg: null, reps: n, date: '2026-11-01' });

function listSources(patch: Partial<ListSources> = {}): ListSources {
  return {
    adminUid: 'profe',
    accessVersion: null,
    profiles: [
      { uid: 'ana', alias: 'Ana', accessVersion: null },
      { uid: 'beto', alias: 'beto', accessVersion: null },
      { uid: 'carla', alias: 'Carla', accessVersion: null },
      { uid: 'profe', alias: 'Profe', accessVersion: null },
    ],
    exercises: [
      { uid: 'ana', id: 'own1', source: 'own', gimnastico: false, current: kg(90) },
      { uid: 'beto', id: 'mu', source: 'own', gimnastico: true, current: reps(5) },
      { uid: 'carla', id: 'own3', source: 'own', gimnastico: false, current: null },
      { uid: 'profe', id: 'own2', source: 'own', gimnastico: false, current: kg(100) },
    ],
    catalog: [
      { id: 'back-sq', name: 'Back squat', gimnastico: false, observacion: null, deleted: false },
    ],
    ...patch,
  };
}

describe('listActiveAthletes (MEJ-A10, MEJ-A13)', () => {
  it('MEJ-A13: activos por su marca vigente, sin el profe, por alias', () => {
    expect(listActiveAthletes(listSources())).toEqual([
      { uid: 'ana', alias: 'Ana', lastMarkDate: '2026-11-01', exerciseCount: 1 },
      { uid: 'beto', alias: 'beto', lastMarkDate: '2026-11-01', exerciseCount: 1 },
    ]);
  });

  it('MEJ-A13: el vínculo toma el modo del catálogo; sin ítem no cuenta', () => {
    const catalog = [
      { id: 'back-sq', name: 'Back squat', gimnastico: false, observacion: null, deleted: false },
      { id: 'pull', name: 'Pull-up', gimnastico: true, observacion: null, deleted: true },
    ];
    const link = (uid: string, id: string, current: ListSources['exercises'][number]['current']) =>
      ({ uid, id, source: 'catalog', gimnastico: null, current }) as const;
    const result = listActiveAthletes(
      listSources({
        catalog,
        exercises: [
          link('ana', 'back-sq', kg(120)),
          link('beto', 'pull', kg(10)),
          link('carla', 'borrado', kg(80)),
        ],
      }),
    );
    expect(result).toEqual([
      { uid: 'ana', alias: 'Ana', lastMarkDate: '2026-11-01', exerciseCount: 1 },
    ]);
  });

  it('MEJ-A10: gimnástico con marca vigente solo en kg no lo hace activo', () => {
    const result = listActiveAthletes(
      listSources({
        exercises: [{ uid: 'beto', id: 'mu', source: 'own', gimnastico: true, current: kg(20) }],
      }),
    );
    expect(result).toEqual([]);
  });

  it('un atleta sin perfil aparece como «Sin alias»', () => {
    const result = listActiveAthletes(listSources({ profiles: [] }));
    expect(result.map((a) => a.alias)).toEqual(['Sin alias', 'Sin alias']);
  });

  it('ATL-A1: la última marca es la fecha más nueva y la cuenta suma los ejercicios con marca', () => {
    const result = listActiveAthletes(
      listSources({
        exercises: [
          { uid: 'ana', id: 'own1', source: 'own', gimnastico: false, current: kg(90) },
          {
            uid: 'ana',
            id: 'back-sq',
            source: 'catalog',
            gimnastico: null,
            current: { rmKg: 120, reps: null, date: '2026-12-01' },
          },
        ],
      }),
    );
    expect(result).toEqual([
      { uid: 'ana', alias: 'Ana', lastMarkDate: '2026-12-01', exerciseCount: 2 },
    ]);
  });

  it('ATL-A1: un gimnástico con reps nulas no suma a la cuenta ni a la fecha', () => {
    const result = listActiveAthletes(
      listSources({
        exercises: [
          { uid: 'ana', id: 'own1', source: 'own', gimnastico: false, current: kg(90) },
          {
            uid: 'ana',
            id: 'mu',
            source: 'own',
            gimnastico: true,
            current: { rmKg: 20, reps: null, date: '2026-12-10' },
          },
        ],
      }),
    );
    expect(result).toEqual([
      { uid: 'ana', alias: 'Ana', lastMarkDate: '2026-11-01', exerciseCount: 1 },
    ]);
  });
});

// ACC-A12, A13: con un código publicado, quién lo cargó. Sale de los mismos documentos.
describe('summarizeAthletes con código de acceso (spec 016)', () => {
  const profiles = [
    { uid: 'zoe', alias: 'zoe', accessVersion: 7 },
    { uid: 'ana', alias: 'Ana', accessVersion: 7 },
    { uid: 'beto', alias: 'beto', accessVersion: 3 },
    { uid: 'carla', alias: '', accessVersion: null },
    { uid: 'profe', alias: 'Profe', accessVersion: null },
  ];
  const catalog = [
    { id: 'bs', name: 'Back squat', gimnastico: false, observacion: null, deleted: false },
  ];
  const exercises = ['ana', 'beto'].map(
    (uid) => ({ uid, id: 'bs', source: 'catalog', gimnastico: null, current: kg(90) }) as const,
  );

  it('ACC-A13: las estadísticas quedan solo con los que cargaron el vigente', () => {
    const result = summarizeAthletes(
      listSources({ accessVersion: 7, profiles, catalog, exercises }),
    );
    expect(result.athletes.map((a) => a.uid)).toEqual(['ana']);
    expect(result.exercises.map((e) => e.marks.map((m) => m.uid))).toEqual([['ana']]);
  });

  it('ATL-A8: activos los que cargaron el vigente e inactivos el resto, sin el profe', () => {
    const { counts } = summarizeAthletes(
      listSources({ accessVersion: 7, profiles, catalog, exercises }),
    );
    // zoe cargó el código y no tiene marcas: cuenta igual. beto cargó uno que ya venció.
    expect(counts).toEqual({ active: 2, inactive: 2 });
  });

  it('ATL-A8: sin código publicado todos cuentan como activos', () => {
    const { counts } = summarizeAthletes(listSources({ profiles, catalog, exercises }));
    expect(counts).toEqual({ active: 4, inactive: 0 });
  });

  it('ACC-A12: todas las cuentas sin el profe, por alias, también sin marcas', () => {
    const result = summarizeAthletes(
      listSources({ accessVersion: 7, profiles, catalog, exercises }),
    );
    expect(result.access).toEqual({
      version: 7,
      members: [
        { uid: 'ana', alias: 'Ana', enabled: true },
        { uid: 'beto', alias: 'beto', enabled: false },
        { uid: 'carla', alias: 'Sin alias', enabled: false },
        { uid: 'zoe', alias: 'zoe', enabled: true },
      ],
    });
  });

  it('ACC-A1: sin código publicado están todos y no hay nada que listar', () => {
    const result = summarizeAthletes(listSources({ profiles, catalog, exercises }));
    expect(result.athletes.map((a) => a.uid)).toEqual(['ana', 'beto']);
    expect(result.access).toBeNull();
  });
});

// LEC-A3, A4: quién tiene marca en cada ejercicio del catálogo, con los mismos documentos.
describe('summarizeByExercise (LEC-A3, LEC-A4)', () => {
  const item = (id: string, name: string, patch: Partial<ListSources['catalog'][number]> = {}) => ({
    id,
    name,
    gimnastico: false,
    observacion: null,
    deleted: false,
    ...patch,
  });
  const link = (uid: string, id: string, current: ListSources['exercises'][number]['current']) =>
    ({ uid, id, source: 'catalog', gimnastico: null, current }) as const;

  it('LEC-A3, A4: por nombre, cada uno con sus atletas de mayor a menor marca', () => {
    const result = summarizeByExercise(
      listSources({
        catalog: [item('sn', 'Snatch'), item('bs', 'Back squat')],
        exercises: [
          link('ana', 'sn', kg(50)),
          link('beto', 'bs', { rmKg: 120, reps: null, date: '2026-12-01' }),
          link('ana', 'bs', kg(150)),
          link('carla', 'bs', kg(97.5)),
        ],
      }),
    );
    expect(result).toEqual([
      {
        id: 'bs',
        name: 'Back squat',
        gimnastico: false,
        marks: [
          { uid: 'ana', alias: 'Ana', value: 150, date: '2026-11-01' },
          { uid: 'beto', alias: 'beto', value: 120, date: '2026-12-01' },
          { uid: 'carla', alias: 'Carla', value: 97.5, date: '2026-11-01' },
        ],
      },
      {
        id: 'sn',
        name: 'Snatch',
        gimnastico: false,
        marks: [{ uid: 'ana', alias: 'Ana', value: 50, date: '2026-11-01' }],
      },
    ]);
  });

  it('LEC-A4: con la misma marca, por alias; dos con el mismo alias aparecen los dos', () => {
    const [squat] = summarizeByExercise(
      listSources({
        profiles: [
          { uid: 'u1', alias: 'Zoe', accessVersion: null },
          { uid: 'u2', alias: 'ana', accessVersion: null },
          { uid: 'u3', alias: 'Zoe', accessVersion: null },
        ],
        catalog: [item('bs', 'Back squat')],
        exercises: [link('u1', 'bs', kg(80)), link('u2', 'bs', kg(80)), link('u3', 'bs', kg(80))],
      }),
    );
    expect(squat?.marks.map((m) => m.uid)).toEqual(['u2', 'u1', 'u3']);
  });

  it('LEC-A4: un gimnástico va en reps y una marca solo en kg no cuenta', () => {
    const result = summarizeByExercise(
      listSources({
        catalog: [item('pu', 'Pull-up', { gimnastico: true })],
        exercises: [link('ana', 'pu', reps(12)), link('beto', 'pu', kg(20))],
      }),
    );
    expect(result).toEqual([
      {
        id: 'pu',
        name: 'Pull-up',
        gimnastico: true,
        marks: [{ uid: 'ana', alias: 'Ana', value: 12, date: '2026-11-01' }],
      },
    ]);
  });

  it.each([
    ['un ejercicio propio', { source: 'own', id: 'own1', gimnastico: false, current: kg(90) }],
    ['uno que el profe borró', { source: 'catalog', id: 'old', gimnastico: null, current: kg(90) }],
    ['uno que ya no está', { source: 'catalog', id: 'x', gimnastico: null, current: kg(90) }],
    ['uno sin marca', { source: 'catalog', id: 'bs', gimnastico: null, current: null }],
  ] as const)('LEC-A3: no aparece %s', (_name, exercise) => {
    const result = summarizeByExercise(
      listSources({
        catalog: [item('bs', 'Back squat'), item('old', 'Viejo', { deleted: true })],
        exercises: [{ uid: 'ana', ...exercise }],
      }),
    );
    expect(result).toEqual([]);
  });

  it('LEC-A3: no aparecen las marcas del admin', () => {
    const result = summarizeByExercise(
      listSources({
        catalog: [item('bs', 'Back squat')],
        exercises: [link('profe', 'bs', kg(200)), link('ana', 'bs', kg(90))],
      }),
    );
    expect(result.flatMap((e) => e.marks.map((m) => m.uid))).toEqual(['ana']);
  });
});

describe('isStaleMark (LEC-A4)', () => {
  it.each([
    ['2026-12-22', false],
    ['2026-09-23', false],
    ['2026-09-22', true],
    ['2025-12-22', true],
    // Cargada con fecha futura: no es vieja.
    ['2027-01-01', false],
  ])('LEC-A4: el 22/12/2026, una del %s → %s', (date, stale) => {
    expect(isStaleMark(date, '2026-12-22')).toBe(stale);
  });
});

const summary = (alias: string, lastMarkDate: string, exerciseCount = 1) => ({
  uid: alias.toLowerCase(),
  alias,
  lastMarkDate,
  exerciseCount,
});

describe('filterAthletes (ATL-A2)', () => {
  const athletes = [summary('Ana', '2026-11-01'), summary('Beto', '2026-12-01')];

  it('ATL-A2: «bet» deja solo a Beto', () => {
    expect(filterAthletes(athletes, 'bet').map((a) => a.alias)).toEqual(['Beto']);
  });

  it('ATL-A2: sin texto o solo espacios, la lista entera', () => {
    expect(filterAthletes(athletes, '  ')).toEqual(athletes);
  });
});

describe('sortAthletes y parseAthleteSort (ATL-A3)', () => {
  it('ATL-A3: recientes primero y, en la misma fecha, por alias', () => {
    const items = [
      summary('Carla', '2026-11-01'),
      summary('Beto', '2026-12-01'),
      summary('Ana', '2026-12-01'),
    ];
    expect(sortAthletes(items, 'recent').map((a) => a.alias)).toEqual(['Ana', 'Beto', 'Carla']);
  });

  it('ATL-A3: A–Z ignora acentos: «Ángel» antes de «Beto»', () => {
    const items = [summary('Beto', '2026-12-01'), summary('Ángel', '2026-11-01')];
    expect(sortAthletes(items, 'name').map((a) => a.alias)).toEqual(['Ángel', 'Beto']);
  });

  it('ATL-A3: no muta el arreglo que recibe', () => {
    const items = [summary('Beto', '2026-11-01'), summary('Ana', '2026-12-01')];
    const copy = [...items];
    sortAthletes(items, 'name');
    sortAthletes(items, 'recent');
    expect(items).toEqual(copy);
  });

  it('ATL-A3: el orden por defecto es «recent»', () => {
    expect(parseAthleteSort(null)).toBe('recent');
    expect(parseAthleteSort('x')).toBe('recent');
    expect(parseAthleteSort('name')).toBe('name');
  });

  it('ATL-A3: las opciones del Segmented', () => {
    expect(ATHLETE_SORTS).toEqual([
      { value: 'recent', label: 'Recientes' },
      { value: 'name', label: 'A–Z' },
    ]);
  });
});

// MEJ-A13: los registros se leen solo del atleta elegido; acá se arman sus ejercicios.
describe('buildAthleteExercises (MEJ-A10, MEJ-A13)', () => {
  const exercises = [
    { id: 'own1', source: 'own', name: 'Zercher', gimnastico: false },
    { id: 'back-sq', source: 'catalog', name: null, gimnastico: null },
    { id: 'sin-marcas', source: 'own', name: 'Snatch', gimnastico: false },
  ] as const;
  const catalog = [
    { id: 'back-sq', name: 'Back squat', gimnastico: false, observacion: null, deleted: false },
  ];
  const mark = (exerciseId: string, date: string, rmKg: number) => {
    const { uid: _uid, ...rest } = entry('ana', exerciseId, date, { rmKg });
    return rest;
  };

  it('MEJ-A10: ejercicios con marca por nombre, vínculo con nombre del catálogo', () => {
    const result = buildAthleteExercises({
      exercises,
      catalog,
      entries: [
        mark('own1', '2026-09-01', 80),
        mark('own1', '2026-11-01', 90),
        mark('back-sq', '2026-10-01', 120),
      ],
    });
    expect(result.map((e) => [e.id, e.name, e.current])).toEqual([
      ['back-sq', 'Back squat', { value: 120, date: '2026-10-01' }],
      ['own1', 'Zercher', { value: 90, date: '2026-11-01' }],
    ]);
    expect(ids(result[1]?.entries ?? [])).toEqual(['2026-11-01', '2026-09-01']);
  });

  it('MEJ-A10: gimnástico cuenta en reps; marcas solo en kg no lo muestran', () => {
    const result = buildAthleteExercises({
      exercises: [{ id: 'mu', source: 'own', name: 'Muscle-up', gimnastico: true }],
      catalog,
      entries: [mark('mu', '2026-11-01', 20)],
    });
    expect(result).toEqual([]);
  });

  it('registros de un ejercicio que ya no existe o de un vínculo sin catálogo se ignoran', () => {
    const result = buildAthleteExercises({
      exercises,
      catalog: [],
      entries: [mark('borrado', '2026-11-01', 90), mark('back-sq', '2026-11-01', 90)],
    });
    expect(result).toEqual([]);
  });

  it('un vínculo a un ítem borrado del catálogo (huérfano) aparece con su nombre', () => {
    const result = buildAthleteExercises({
      exercises,
      catalog: catalog.map((item) => ({ ...item, deleted: true })),
      entries: [mark('back-sq', '2026-11-01', 120)],
    });
    expect(result.map((e) => e.name)).toEqual(['Back squat']);
  });
});
