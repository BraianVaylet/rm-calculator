import { describe, expect, it } from 'vitest';
import { type AthleteSources, buildAthletes } from './athletes';
import type { RmEntry } from './models';

// MEJ-A10: unión de perfiles, ejercicios, registros y catálogo en los atletas activos
// (con al menos una marca) que ve el profe. Pura: el adaptador solo trae los documentos.

let next = 0;
function entry(
  uid: string,
  exerciseId: string,
  date: string,
  value: { rmKg?: number; reps?: number },
): AthleteSources['entries'][number] {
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

function sources(patch: Partial<AthleteSources> = {}): AthleteSources {
  return {
    adminUid: 'profe',
    profiles: [
      { uid: 'ana', alias: 'Ana' },
      { uid: 'beto', alias: 'beto' },
      { uid: 'carla', alias: 'Carla' },
      { uid: 'profe', alias: 'Profe' },
    ],
    exercises: [
      { uid: 'ana', id: 'own1', source: 'own', name: 'Zercher', gimnastico: false },
      { uid: 'ana', id: 'back-sq', source: 'catalog', name: null, gimnastico: null },
      { uid: 'beto', id: 'mu', source: 'own', name: 'Muscle-up', gimnastico: true },
      { uid: 'profe', id: 'own2', source: 'own', name: 'Clean', gimnastico: false },
    ],
    entries: [],
    catalog: [
      { id: 'back-sq', name: 'Back squat', gimnastico: false, observacion: null, deleted: false },
    ],
    ...patch,
  };
}

const ids = (entries: readonly RmEntry[]) => entries.map((e) => e.date);

describe('buildAthletes (MEJ-A10)', () => {
  it('MEJ-A10: solo atletas con al menos una marca, sin el profe, por alias', () => {
    const result = buildAthletes(
      sources({
        entries: [
          entry('beto', 'mu', '2026-11-01', { reps: 5 }),
          entry('ana', 'own1', '2026-11-01', { rmKg: 90 }),
          entry('profe', 'own2', '2026-11-01', { rmKg: 100 }),
        ],
      }),
    );
    expect(result.map((a) => a.alias)).toEqual(['Ana', 'beto']);
  });

  it('MEJ-A10: el vínculo toma nombre y modo del catálogo; ejercicios por nombre', () => {
    const [ana] = buildAthletes(
      sources({
        entries: [
          entry('ana', 'own1', '2026-11-01', { rmKg: 90 }),
          entry('ana', 'back-sq', '2026-10-01', { rmKg: 120 }),
        ],
      }),
    );
    expect(ana?.exercises.map((e) => [e.id, e.name, e.gimnastico])).toEqual([
      ['back-sq', 'Back squat', false],
      ['own1', 'Zercher', false],
    ]);
  });

  it('MEJ-A10: registros de fecha más nueva primero y la marca vigente es la última', () => {
    const [ana] = buildAthletes(
      sources({
        entries: [
          entry('ana', 'own1', '2026-09-01', { rmKg: 80 }),
          entry('ana', 'own1', '2026-11-01', { rmKg: 90 }),
          entry('ana', 'own1', '2026-10-01', { rmKg: 85 }),
        ],
      }),
    );
    const zercher = ana?.exercises[0];
    expect(ids(zercher?.entries ?? [])).toEqual(['2026-11-01', '2026-10-01', '2026-09-01']);
    expect(zercher?.current).toEqual({ value: 90, date: '2026-11-01' });
  });

  it('MEJ-A10: gimnástico cuenta en reps; marcas solo en kg no lo hacen activo', () => {
    const result = buildAthletes(
      sources({ entries: [entry('beto', 'mu', '2026-11-01', { rmKg: 20 })] }),
    );
    expect(result).toEqual([]);
  });

  it('registros de un ejercicio que ya no existe o de un vínculo sin catálogo se ignoran', () => {
    const result = buildAthletes(
      sources({
        catalog: [],
        entries: [
          entry('ana', 'borrado', '2026-11-01', { rmKg: 90 }),
          entry('ana', 'back-sq', '2026-11-01', { rmKg: 90 }),
        ],
      }),
    );
    expect(result).toEqual([]);
  });

  it('un vínculo a un ítem borrado del catálogo (huérfano) aparece con su nombre', () => {
    const [ana] = buildAthletes(
      sources({
        catalog: [
          {
            id: 'back-sq',
            name: 'Back squat',
            gimnastico: false,
            observacion: null,
            deleted: true,
          },
        ],
        entries: [entry('ana', 'back-sq', '2026-11-01', { rmKg: 120 })],
      }),
    );
    expect(ana?.exercises.map((e) => e.name)).toEqual(['Back squat']);
  });

  it('un atleta sin perfil aparece como «Sin alias»', () => {
    const result = buildAthletes(
      sources({
        profiles: [],
        entries: [entry('ana', 'own1', '2026-11-01', { rmKg: 90 })],
      }),
    );
    expect(result.map((a) => [a.uid, a.alias])).toEqual([['ana', 'Sin alias']]);
  });
});
