import { describe, expect, it } from 'vitest';
import { MemoryBackend } from '../test/memoryRepositories';
import { createPendingTracker } from './pendingTracker';
import { trackAccountWrites, trackWrites } from './trackWrites';

// Cada WriteResult.synced de los repositorios se registra en el tracker de la
// app (006 tech §3), sin que la UI tenga que acordarse.
const flush = () => new Promise((r) => setTimeout(r, 0));

function setup() {
  const backend = new MemoryBackend();
  const tracker = createPendingTracker();
  const repo = trackWrites(backend.exercisesFor('u1'), tracker);
  return { backend, tracker, repo };
}

const input = {
  name: 'Back squat',
  gimnastico: false,
  observacion: null,
  dolor: false,
  entry: { rmKg: 100, date: '2026-01-10' },
};

describe('trackWrites', () => {
  it('sin red cada escritura suma 1; al volver la señal vuelven a 0', async () => {
    const { backend, tracker, repo } = setup();
    backend.setOnline(false);
    const { value: id } = await repo.create(input);
    await repo.rename(id, 'Front squat');
    await repo.updateMeta(id, { gimnastico: false, observacion: null, dolor: true });
    const { value: entryId } = await repo.addEntry(id, { rmKg: 110, date: '2026-03-01' });
    await repo.updateEntry(id, entryId, { rmKg: 112, date: '2026-03-01' });
    const serie = { reps: 5, kg: 80, date: '2026-03-02' };
    const { value: serieId } = await repo.addSerie(id, entryId, serie);
    await repo.removeSerie(id, entryId, { ...serie, id: serieId });
    await repo.removeEntry(id, entryId);
    await repo.remove(id);
    expect(tracker.count()).toBe(9);

    backend.setOnline(true);
    await flush();
    expect(tracker.count()).toBe(0);
  });

  it('devuelve el mismo WriteResult y no registra lo que falla antes de escribir', async () => {
    const { tracker, repo } = setup();
    const result = await repo.create(input);
    expect(typeof result.value).toBe('string');
    await expect(result.synced).resolves.toBeUndefined();
    await expect(repo.rename(result.value, '')).rejects.toMatchObject({ code: 'VALIDATION' });
    await flush();
    expect(tracker.count()).toBe(0);
  });

  it('las lecturas pasan sin cambios', async () => {
    const { repo } = setup();
    const items = await new Promise((resolve) => {
      const off = repo.watchList(
        (value) => {
          queueMicrotask(off);
          resolve(value);
        },
        () => {},
      );
    });
    expect(items).toEqual([]);
  });
});

describe('trackAccountWrites', () => {
  it('ACC-A15: el alias cambiado sin señal cuenta como pendiente', async () => {
    const backend = new MemoryBackend();
    const tracker = createPendingTracker();
    const account = trackAccountWrites(backend.account, tracker);
    await account.ensureSeeded('u1', 'Atleta', '2026-06-10');
    backend.setOnline(false);
    await account.updateAlias('u1', 'Otro alias');
    expect(tracker.count()).toBe(1);
    expect(await account.getProfile('u1')).toMatchObject({ alias: 'Otro alias' });

    backend.setOnline(true);
    await flush();
    expect(tracker.count()).toBe(0);
  });
});
