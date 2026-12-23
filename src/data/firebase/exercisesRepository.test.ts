import type { Firestore } from 'firebase/firestore';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MAX_BATCH_OPS } from './accountRepository';
import { createExercisesRepository } from './exercisesRepository';

// Lo que el emulador no deja ver en remove: lotes de hasta 500 y el ejercicio en
// el último. El comportamiento se prueba con el contrato contra el emulador.
type Ref = { path: string; id: string };

const fs = vi.hoisted(() => ({ batches: [] as string[][], entries: [] as string[] }));

vi.mock('firebase/firestore', () => {
  const ref = (...segments: string[]): Ref => ({
    path: segments.join('/'),
    id: segments.at(-1) ?? '',
  });
  return {
    collection: (parent: unknown, ...segments: string[]) =>
      typeof parent === 'object' && parent !== null && 'path' in parent
        ? ref((parent as Ref).path, ...segments)
        : ref(...segments),
    doc: (parent: unknown, ...segments: string[]) =>
      typeof parent === 'object' && parent !== null && 'path' in parent
        ? ref((parent as Ref).path, ...segments)
        : ref(...segments),
    getDocs: async (collectionRef: Ref) => ({
      docs: fs.entries.map((id) => ({ id, ref: ref(collectionRef.path, id) })),
    }),
    writeBatch: () => {
      const ops: string[] = [];
      return {
        delete: (r: Ref) => ops.push(r.path),
        commit: async () => {
          fs.batches.push(ops);
        },
      };
    },
    arrayRemove: vi.fn(),
    arrayUnion: vi.fn(),
    getDoc: vi.fn(),
    onSnapshot: vi.fn(),
    serverTimestamp: vi.fn(),
  };
});

const repo = createExercisesRepository({ db: {} as Firestore }, 'u1');

beforeEach(() => {
  fs.batches.length = 0;
  fs.entries = [];
});

describe('remove (003 tech §4)', () => {
  it(`borra en lotes de hasta ${MAX_BATCH_OPS}, con el ejercicio en el último`, async () => {
    fs.entries = Array.from({ length: 1200 }, (_, i) => `e${i}`);
    const { synced } = await repo.remove('ex1');
    await synced;
    expect(fs.batches.map((b) => b.length)).toEqual([500, 500, 201]);
    expect(fs.batches.at(-1)?.at(-1)).toBe('users/u1/exercises/ex1');
    expect(new Set(fs.batches.flat()).size).toBe(1201);
  });

  it('con pocos registros es un solo lote atómico', async () => {
    fs.entries = ['e1', 'e2'];
    await (await repo.remove('ex1')).synced;
    expect(fs.batches).toEqual([
      [
        'users/u1/exercises/ex1/entries/e1',
        'users/u1/exercises/ex1/entries/e2',
        'users/u1/exercises/ex1',
      ],
    ]);
  });
});
