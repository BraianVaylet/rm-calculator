import { describe, expect, it } from 'vitest';
import {
  ATHLETE_SORTS,
  buildAthleteExercises,
  filterAthletes,
  listActiveAthletes,
  parseAthleteSort,
  sortAthletes,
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
type ListSources = Parameters<typeof listActiveAthletes>[0];

const kg = (rmKg: number) => ({ rmKg, reps: null, date: '2026-11-01' });
const reps = (n: number) => ({ rmKg: null, reps: n, date: '2026-11-01' });

function listSources(patch: Partial<ListSources> = {}): ListSources {
  return {
    adminUid: 'profe',
    profiles: [
      { uid: 'ana', alias: 'Ana' },
      { uid: 'beto', alias: 'beto' },
      { uid: 'carla', alias: 'Carla' },
      { uid: 'profe', alias: 'Profe' },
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
