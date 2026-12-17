import { describe, expect, it, vi } from 'vitest';
import type { ExerciseListItem } from '../domain/models';
import { createLocalSnapshot, createMemoryStorage, type SessionSnapshot } from './localSnapshot';
import type { ExerciseDetail, ExercisesRepository } from './ports';

// MEJ-A7, A8: copia local de la sesión y de lo último visto, para entrar sin
// esperar a Auth ni a la red (stale-while-revalidate), y que se borra al salir.

const session: SessionSnapshot = {
  uid: 'ana',
  email: 'ana@example.com',
  emailVerified: true,
  displayName: 'Ana',
  provider: 'password',
  alias: 'Anita',
  isAdmin: false,
};

const item: ExerciseListItem = {
  id: 'clean',
  name: 'Clean',
  gimnastico: false,
  observacion: null,
  dolor: false,
  currentRm: { rmKg: 80, date: '2026-12-01' },
  currentReps: null,
  source: 'own',
  orphaned: false,
};

const detail: ExerciseDetail = {
  id: 'clean',
  name: 'Clean',
  gimnastico: false,
  createdAt: 1,
  observacion: null,
  dolor: false,
  entries: [{ id: 'e1', rmKg: 80, reps: null, date: '2026-12-01', comment: null, createdAt: 2 }],
  source: 'own',
  orphaned: false,
};

/** Repositorio que solo emite cuando el test lo pide. */
function controllableRepo() {
  const list: ((items: ExerciseListItem[]) => void)[] = [];
  const details: ((value: ExerciseDetail | null) => void)[] = [];
  const repo = {
    watchList: vi.fn((onData) => {
      list.push((items) => onData(items, { pending: false }));
      return () => {};
    }),
    watchDetail: vi.fn((_id, onData) => {
      details.push((value) => onData(value, { pending: false }));
      return () => {};
    }),
  } as unknown as ExercisesRepository;
  return {
    repo,
    emitList: (items: ExerciseListItem[]) => {
      for (const emit of list) emit(items);
    },
    emitDetail: (value: ExerciseDetail | null) => {
      for (const emit of details) emit(value);
    },
  };
}

describe('localSnapshot: sesión', () => {
  it('MEJ-A7: guarda y devuelve la última sesión', () => {
    const snapshot = createLocalSnapshot(createMemoryStorage());
    expect(snapshot.readSession()).toBeNull();
    snapshot.writeSession(session);
    expect(snapshot.readSession()).toEqual(session);
  });

  it('una copia corrupta o de otra forma se ignora', () => {
    const storage = createMemoryStorage();
    const snapshot = createLocalSnapshot(storage);
    storage.setItem('rmdq:v1:session', '{nope');
    expect(snapshot.readSession()).toBeNull();
    storage.setItem('rmdq:v1:session', JSON.stringify({ uid: 3 }));
    expect(snapshot.readSession()).toBeNull();
  });

  it('sin almacenamiento disponible no rompe y no recuerda nada', () => {
    const snapshot = createLocalSnapshot(null);
    snapshot.writeSession(session);
    expect(snapshot.readSession()).toBeNull();
    expect(() => snapshot.clear()).not.toThrow();
  });
});

describe('localSnapshot: datos (stale-while-revalidate)', () => {
  it('MEJ-A7: la lista emite primero la copia y después lo que llega del repositorio', () => {
    const storage = createMemoryStorage();
    const first = controllableRepo();
    createLocalSnapshot(storage).wrapExercises('ana', first.repo).watchList(vi.fn(), vi.fn());
    first.emitList([item]);

    // Arranque siguiente: la copia sale al suscribirse, sin esperar al repositorio.
    const next = controllableRepo();
    const onData = vi.fn();
    createLocalSnapshot(storage).wrapExercises('ana', next.repo).watchList(onData, vi.fn());
    expect(onData).toHaveBeenCalledTimes(1);
    expect(onData).toHaveBeenLastCalledWith([item], { pending: false });
    next.emitList([]);
    expect(onData).toHaveBeenLastCalledWith([], { pending: false });
  });

  it('MEJ-A7: cada detalle tiene su copia; un null la borra', () => {
    const storage = createMemoryStorage();
    const first = controllableRepo();
    const wrapped = createLocalSnapshot(storage).wrapExercises('ana', first.repo);
    wrapped.watchDetail('clean', vi.fn(), vi.fn());
    first.emitDetail(detail);

    const onData = vi.fn();
    const other = vi.fn();
    const next = controllableRepo();
    const again = createLocalSnapshot(storage).wrapExercises('ana', next.repo);
    again.watchDetail('clean', onData, vi.fn());
    again.watchDetail('snatch', other, vi.fn());
    expect(onData).toHaveBeenCalledWith(detail, { pending: false });
    expect(other).not.toHaveBeenCalled();

    next.emitDetail(null);
    const onDataLater = vi.fn();
    createLocalSnapshot(storage)
      .wrapExercises('ana', controllableRepo().repo)
      .watchDetail('clean', onDataLater, vi.fn());
    expect(onDataLater).not.toHaveBeenCalled();
  });

  it('las copias son por cuenta: otro uid no ve la lista ajena', () => {
    const storage = createMemoryStorage();
    const first = controllableRepo();
    createLocalSnapshot(storage).wrapExercises('ana', first.repo).watchList(vi.fn(), vi.fn());
    first.emitList([item]);
    const onData = vi.fn();
    createLocalSnapshot(storage)
      .wrapExercises('beto', controllableRepo().repo)
      .watchList(onData, vi.fn());
    expect(onData).not.toHaveBeenCalled();
  });

  it('desuscribirse corta la suscripción del repositorio', () => {
    const off = vi.fn();
    const repo = { watchList: vi.fn(() => off) } as unknown as ExercisesRepository;
    createLocalSnapshot(createMemoryStorage())
      .wrapExercises('ana', repo)
      .watchList(vi.fn(), vi.fn())();
    expect(off).toHaveBeenCalledOnce();
  });
});

describe('localSnapshot.clear (MEJ-A8)', () => {
  it('MEJ-A8: borra la sesión y todas las copias, y deja las preferencias', () => {
    const storage = createMemoryStorage();
    storage.setItem('bv-theme', 'dark');
    const snapshot = createLocalSnapshot(storage);
    snapshot.writeSession(session);
    const repo = controllableRepo();
    snapshot.wrapExercises('ana', repo.repo).watchList(vi.fn(), vi.fn());
    repo.emitList([item]);

    snapshot.clear();
    expect(snapshot.readSession()).toBeNull();
    const onData = vi.fn();
    snapshot.wrapExercises('ana', controllableRepo().repo).watchList(onData, vi.fn());
    expect(onData).not.toHaveBeenCalled();
    expect(storage.getItem('bv-theme')).toBe('dark');
  });

  it('INS-A3: «No volver a preguntar» (instalar la app) sobrevive al cierre de sesión', () => {
    const storage = createMemoryStorage();
    storage.setItem('bv-install-never', '1');
    const snapshot = createLocalSnapshot(storage);
    snapshot.writeSession(session);
    snapshot.clear();
    expect(storage.getItem('bv-install-never')).toBe('1');
  });
});
