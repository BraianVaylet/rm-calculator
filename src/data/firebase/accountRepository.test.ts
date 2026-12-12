import type { Firestore } from 'firebase/firestore';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createAccountRepository, MAX_BATCH_OPS } from './accountRepository';

// Lo que el emulador no deja ver en deleteAllData: el tamaño de cada lote (el
// emulador acepta lotes de más de 500) y el orden hijos → padres. El resto se
// prueba contra el emulador en tests/integration/accountRepository.test.ts.
type Ref = { path: string };

const fs = vi.hoisted(() => ({
  batches: [] as string[][],
  tree: new Map<string, string[]>(),
}));

vi.mock('firebase/firestore', () => {
  const ref = (...segments: string[]): Ref => ({ path: segments.join('/') });
  return {
    collection: (parent: unknown, ...segments: string[]) =>
      typeof parent === 'object' && parent !== null && 'path' in parent
        ? ref((parent as Ref).path, ...segments)
        : ref(...segments),
    doc: (_db: unknown, ...segments: string[]) => ref(...segments),
    getDocs: async (collectionRef: Ref) => ({
      docs: (fs.tree.get(collectionRef.path) ?? []).map((id) => ({
        id,
        ref: ref(collectionRef.path, id),
      })),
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
    getDoc: vi.fn(),
    runTransaction: vi.fn(),
    serverTimestamp: vi.fn(),
  };
});

const repo = createAccountRepository({ db: {} as Firestore });
const ids = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => `${prefix}${i}`);

beforeEach(() => {
  fs.batches.length = 0;
  fs.tree.clear();
});

describe('deleteAllData (002 tech §2)', () => {
  it(`borra en lotes de hasta ${MAX_BATCH_OPS} operaciones`, async () => {
    fs.tree.set('users/u1/exercises', ['a', 'b']);
    fs.tree.set('users/u1/exercises/a/entries', ids('ea', 700));
    fs.tree.set('users/u1/exercises/b/entries', ids('eb', 300));

    await repo.deleteAllData('u1');

    // 1000 registros + 2 ejercicios + 1 perfil
    expect(fs.batches.map((b) => b.length)).toEqual([500, 500, 3]);
    expect(new Set(fs.batches.flat()).size).toBe(1003);
  });

  it('borra registros, después ejercicios y al final el perfil', async () => {
    fs.tree.set('users/u1/exercises', ['a']);
    fs.tree.set('users/u1/exercises/a/entries', ['e1', 'e2']);

    await repo.deleteAllData('u1');

    expect(fs.batches.flat()).toEqual([
      'users/u1/exercises/a/entries/e1',
      'users/u1/exercises/a/entries/e2',
      'users/u1/exercises/a',
      'users/u1',
    ]);
  });

  it('sin ejercicios borra solo el perfil', async () => {
    await repo.deleteAllData('u1');
    expect(fs.batches).toEqual([['users/u1']]);
  });
});
