import { describe, expect, it, vi } from 'vitest';
import type { ExerciseDetail } from '../data/ports';
import type { ExerciseListItem } from '../domain/models';
import { runAccessContract } from './contracts/accessContract';
import { runCatalogContract } from './contracts/catalogContract';
import { nextEmission, runDataContract } from './contracts/dataContract';
import { MemoryBackend } from './memoryRepositories';

runDataContract('fake en memoria', async () => {
  const backend = new MemoryBackend();
  return {
    account: backend.account,
    exercises: backend.exercisesFor('u1'),
    uid: 'u1',
    putCatalogItem: async (item) => backend.putCatalogItem(item),
  };
});

runCatalogContract('fake en memoria', async () => {
  const backend = new MemoryBackend();
  backend.setAdmin('profe');
  return { catalog: backend.catalog, account: backend.account, adminUid: 'profe' };
});

runAccessContract('fake en memoria', async () => {
  const backend = new MemoryBackend();
  backend.setAdmin('u1');
  return { account: backend.account, access: backend.access, uid: 'u1' };
});

const input = {
  name: 'Clean',
  gimnastico: false,
  observacion: null,
  dolor: false,
  entry: { rmKg: 80, date: '2026-06-10' },
};

const settled = (p: Promise<unknown>) => {
  const state = { done: false };
  p.then(
    () => {
      state.done = true;
    },
    () => {
      state.done = true;
    },
  );
  return state;
};

describe('MemoryBackend sin señal (spec 006)', () => {
  it('la escritura se aplica al instante y synced espera a la red', async () => {
    const backend = new MemoryBackend();
    const repo = backend.exercisesFor('u1');
    backend.setOnline(false);

    const { value: id, synced } = await repo.create(input);
    const sync = settled(synced);
    const pending = await nextEmission<ExerciseListItem[]>(
      (d, e) => repo.watchList(d, e),
      (items) => items.length === 1,
    );
    expect(pending.value[0]?.id).toBe(id);
    expect(pending.meta).toEqual({ pending: true });
    await Promise.resolve();
    expect(sync.done).toBe(false);

    backend.setOnline(true);
    await expect(synced).resolves.toBeUndefined();
    const confirmed = await nextEmission<ExerciseListItem[]>(
      (d, e) => repo.watchList(d, e),
      (_, meta) => !meta.pending,
    );
    expect(confirmed.value).toHaveLength(1);
  });

  it('el pendiente del detalle es solo de ese ejercicio', async () => {
    const backend = new MemoryBackend();
    const repo = backend.exercisesFor('u1');
    const { value: a, synced } = await repo.create(input);
    await synced;
    backend.setOnline(false);
    await repo.create({ ...input, name: 'Snatch' });

    const detail = await nextEmission((d, e) => repo.watchDetail(a, d, e));
    expect(detail.meta).toEqual({ pending: false });
    const list = await nextEmission((d, e) => repo.watchList(d, e));
    expect(list.meta).toEqual({ pending: true });
  });

  it('las operaciones que requieren red rechazan con NETWORK', async () => {
    const backend = new MemoryBackend();
    backend.setOnline(false);
    await expect(backend.account.ensureSeeded('u1', 'Atleta', '2026-06-10')).rejects.toMatchObject({
      code: 'NETWORK',
    });
    await expect(backend.account.deleteAllData('u1')).rejects.toMatchObject({ code: 'NETWORK' });
    for (const work of [
      () => backend.access.status('u1'),
      () => backend.access.published(),
      () => backend.access.enabledCount(1),
      () => backend.access.redeem('u1', 'ABC23D'),
      () => backend.access.publish({ code: 'ABC23D' }),
    ]) {
      await expect(work()).rejects.toMatchObject({ code: 'NETWORK' });
    }
  });
});

describe('MemoryBackend', () => {
  it('los datos de cada usuario están aislados', async () => {
    const backend = new MemoryBackend();
    await backend.exercisesFor('u1').create(input);
    const other = await nextEmission((d, e) => backend.exercisesFor('u2').watchList(d, e));
    expect(other.value).toEqual([]);
  });

  it('desuscribirse corta las emisiones', async () => {
    const backend = new MemoryBackend();
    const repo = backend.exercisesFor('u1');
    const onData = vi.fn();
    const unsubscribe = repo.watchList(onData, () => {});
    await vi.waitFor(() => expect(onData).toHaveBeenCalledTimes(1));
    unsubscribe();
    await repo.create(input);
    await new Promise((r) => setTimeout(r, 10));
    expect(onData).toHaveBeenCalledTimes(1);
  });

  it('ensureSeeded valida el alias', async () => {
    const backend = new MemoryBackend();
    await expect(backend.account.ensureSeeded('u1', 'x', '2026-06-10')).rejects.toMatchObject({
      code: 'VALIDATION',
    });
  });

  it('las emisiones son copias: mutarlas no cambia el estado', async () => {
    const backend = new MemoryBackend();
    const repo = backend.exercisesFor('u1');
    const { value: id } = await repo.create(input);
    const first = await nextEmission<ExerciseDetail | null>((d, e) => repo.watchDetail(id, d, e));
    first.value?.entries.pop();
    const again = await nextEmission<ExerciseDetail | null>((d, e) => repo.watchDetail(id, d, e));
    expect(again.value?.entries).toHaveLength(1);
  });
});
