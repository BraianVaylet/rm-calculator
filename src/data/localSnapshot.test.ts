import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AthleteExercise, AthleteSummary, AthletesOverview } from '../domain/athletes';
import { AppError } from '../domain/errors';
import type { ExerciseListItem } from '../domain/models';
import {
  type CatalogCopy,
  createLocalSnapshot,
  createMemoryStorage,
  type HistoryCopy,
  type SessionSnapshot,
} from './localSnapshot';
import type { AthletesRepository, ExerciseDetail, ExercisesRepository } from './ports';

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
  accountCreatedAt: 1000,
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
  addedAt: null,
};

const detail: ExerciseDetail = {
  id: 'clean',
  name: 'Clean',
  gimnastico: false,
  createdAt: 1,
  observacion: null,
  dolor: false,
  entries: [
    {
      id: 'e1',
      rmKg: 80,
      reps: null,
      date: '2026-12-01',
      comment: null,
      createdAt: 2,
      series: [{ id: 's1', reps: 5, kg: 60, date: '2026-12-02' }],
    },
  ],
  source: 'own',
  orphaned: false,
};

/** Cómo guardaba los registros una versión anterior a las series (spec 018). */
const withoutSeries = detail.entries.map(({ series: _, ...entry }) => entry);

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

// Spec 017: lo que los adaptadores guardan para pedir solo lo que cambió.
describe('localSnapshot: copias del catálogo y los historiales', () => {
  const catalog: CatalogCopy = {
    items: [
      {
        id: 'snatch',
        name: 'Snatch',
        gimnastico: false,
        observacion: null,
        deleted: false,
        createdAt: 1000,
      },
    ],
    version: '1766400000.123456000',
    fullAt: 2000,
  };
  const history: HistoryCopy = { version: '1766400000.5', entries: detail.entries };

  it('LEC-A7, A9: guarda y devuelve el catálogo y el historial de cada ejercicio', () => {
    const storage = createMemoryStorage();
    const copies = createLocalSnapshot(storage);
    expect(copies.readCatalog()).toBeNull();
    expect(copies.readHistory('ana', 'clean')).toBeNull();

    copies.writeCatalog(catalog);
    copies.writeHistory('ana', 'clean', history);
    // Otra carga de la app: lo guardado sigue.
    const reopened = createLocalSnapshot(storage);
    expect(reopened.readCatalog()).toEqual(catalog);
    expect(reopened.readHistory('ana', 'clean')).toEqual(history);
    expect(reopened.readHistory('beto', 'clean')).toBeNull();
    expect(reopened.readHistory('ana', 'snatch')).toBeNull();

    copies.writeHistory('ana', 'clean', null);
    expect(copies.readHistory('ana', 'clean')).toBeNull();
  });

  // MEJ-A8: vale para el cierre de sesión, la baja y el ingreso con otra cuenta.
  it('LEC-A11: clear las borra', () => {
    const storage = createMemoryStorage();
    const copies = createLocalSnapshot(storage);
    copies.writeCatalog(catalog);
    copies.writeHistory('ana', 'clean', history);
    copies.clear();
    expect(storage.length).toBe(0);
  });

  it('LEC-A7, A9: una copia con otra forma se ignora: se lee completo', () => {
    const storage = createMemoryStorage();
    const copies = createLocalSnapshot(storage);
    copies.writeCatalog(catalog);
    copies.writeHistory('ana', 'clean', history);
    for (const broken of ['{', 'null', '[]', '{"version":1}', '{"version":"x","items":[]}']) {
      for (let i = 0; i < storage.length; i++) storage.setItem(storage.key(i) ?? '', broken);
      expect(copies.readCatalog()).toBeNull();
      expect(copies.readHistory('ana', 'clean')).toBeNull();
    }
  });
});

describe('localSnapshot: copias anteriores a las series (018 tech §6)', () => {
  const old = (entries: unknown) => ({ version: '1766400000.5', entries }) as HistoryCopy;

  it('SER-A14: un historial guardado sin series se descarta, para leerlo de nuevo', () => {
    const copies = createLocalSnapshot(createMemoryStorage());
    copies.writeHistory('ana', 'clean', old(withoutSeries));
    expect(copies.readHistory('ana', 'clean')).toBeNull();
    // Alcanza con que a uno le falte.
    copies.writeHistory('ana', 'clean', old([...detail.entries, ...withoutSeries]));
    expect(copies.readHistory('ana', 'clean')).toBeNull();
    copies.writeHistory('ana', 'clean', old([null]));
    expect(copies.readHistory('ana', 'clean')).toBeNull();
  });

  it('SER-A14: un detalle guardado sin series no se muestra; se espera al repositorio', () => {
    const storage = createMemoryStorage();
    const first = controllableRepo();
    createLocalSnapshot(storage)
      .wrapExercises('ana', first.repo)
      .watchDetail('clean', vi.fn(), vi.fn());
    first.emitDetail({ ...detail, entries: withoutSeries } as unknown as ExerciseDetail);

    const onData = vi.fn();
    const next = controllableRepo();
    createLocalSnapshot(storage)
      .wrapExercises('ana', next.repo)
      .watchDetail('clean', onData, vi.fn());
    expect(onData).not.toHaveBeenCalled();
    next.emitDetail(detail);
    expect(onData).toHaveBeenCalledExactlyOnceWith(detail, { pending: false });
  });
});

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
    storage.setItem('rmdq:v2:session', '{nope');
    expect(snapshot.readSession()).toBeNull();
    storage.setItem('rmdq:v2:session', JSON.stringify({ uid: 3 }));
    expect(snapshot.readSession()).toBeNull();
  });

  it('DATA-17: una copia de la versión anterior se ignora sin error y se borra', () => {
    const storage = createMemoryStorage();
    storage.setItem('rmdq:v1:session', JSON.stringify(session));
    storage.setItem('rmdq:v1:ana:list', JSON.stringify([item]));
    storage.setItem('bv-sort', 'load');
    const snapshot = createLocalSnapshot(storage);
    expect(snapshot.readSession()).toBeNull();
    expect(storage.getItem('rmdq:v1:session')).toBeNull();
    expect(storage.getItem('rmdq:v1:ana:list')).toBeNull();
    expect(storage.getItem('bv-sort')).toBe('load');
  });

  it('DATA-17: sin fecha de alta conocida la sesión vale igual', () => {
    const snapshot = createLocalSnapshot(createMemoryStorage());
    snapshot.writeSession({ ...session, accountCreatedAt: null });
    expect(snapshot.readSession()?.accountCreatedAt).toBeNull();
  });

  it('sin almacenamiento disponible no rompe y no recuerda nada', () => {
    const snapshot = createLocalSnapshot(null);
    snapshot.writeSession(session);
    expect(snapshot.readSession()).toBeNull();
    expect(() => snapshot.clear()).not.toThrow();
  });
});

describe('localSnapshot: acceso (ACC-A6)', () => {
  it('ACC-A6: guarda lo último que se supo de cada cuenta', () => {
    const snapshot = createLocalSnapshot(createMemoryStorage());
    expect(snapshot.readAccess('ana')).toBeNull();
    snapshot.writeAccess('ana', { state: 'required', message: 'Pasá por recepción' });
    expect(snapshot.readAccess('ana')).toEqual({
      state: 'required',
      message: 'Pasá por recepción',
    });
    expect(snapshot.readAccess('beto')).toBeNull();
    snapshot.writeAccess('ana', { state: 'allowed' });
    expect(snapshot.readAccess('ana')).toEqual({ state: 'allowed' });
  });

  it.each(['{', '"allowed"', '{"state":"checking"}', '{"state":"required","message":5}'])(
    'una copia de otra forma se ignora: %s',
    (raw) => {
      const storage = createMemoryStorage();
      storage.setItem('rmdq:v2:ana:access', raw);
      expect(createLocalSnapshot(storage).readAccess('ana')).toBeNull();
    },
  );

  it('MEJ-A8: clear la borra', () => {
    const snapshot = createLocalSnapshot(createMemoryStorage());
    snapshot.writeAccess('ana', { state: 'allowed' });
    snapshot.clear();
    expect(snapshot.readAccess('ana')).toBeNull();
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

  it('USO-A17: la copia de la lista se puede leer sin suscribirse', () => {
    const storage = createMemoryStorage();
    const snapshot = createLocalSnapshot(storage);
    expect(snapshot.readList('ana')).toBeUndefined();
    const { repo, emitList } = controllableRepo();
    snapshot.wrapExercises('ana', repo).watchList(vi.fn(), vi.fn());
    emitList([item]);
    expect(snapshot.readList('ana')).toEqual([item]);
    expect(snapshot.readList('beto')).toBeUndefined();
    snapshot.clear();
    expect(snapshot.readList('ana')).toBeUndefined();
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

describe('localSnapshot: «Atletas» se lee una vez por día (ATL-A7)', () => {
  const ana: AthleteSummary = {
    uid: 'ana',
    alias: 'Ana',
    lastMarkDate: '2026-12-01',
    exerciseCount: 1,
  };
  const overview: AthletesOverview = {
    athletes: [ana],
    access: { version: 7, members: [{ uid: 'ana', alias: 'Ana', enabled: true }] },
    counts: { active: 1, inactive: 0 },
    exercises: [
      {
        id: 'snatch',
        name: 'Snatch',
        gimnastico: false,
        marks: [{ uid: 'ana', alias: 'Ana', value: 50, date: '2026-12-01' }],
      },
    ],
  };
  const clean: AthleteExercise = {
    id: 'clean',
    name: 'Clean',
    gimnastico: false,
    entries: detail.entries,
    current: { value: 80, date: '2026-12-01' },
  };

  /** Servidor de prueba: cuenta lo que se le pide y fecha cada lectura. */
  function server() {
    return {
      list: vi.fn<AthletesRepository['list']>(async () => ({ data: overview, readAt: Date.now() })),
      load: vi.fn<AthletesRepository['load']>(async () => ({ data: [clean], readAt: Date.now() })),
    };
  }
  const at = (day: number, hour: number) => vi.setSystemTime(new Date(2026, 11, day, hour));

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    at(22, 9);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('ATL-A7: en el mismo día la lista sale de lo guardado, con la fecha de su lectura', async () => {
    const storage = createMemoryStorage();
    const repo = server();
    const first = await createLocalSnapshot(storage).wrapAthletes(repo).list('profe');
    at(22, 23);
    // Otra instancia sobre el mismo almacenamiento: como recargar o reabrir la app.
    const later = await createLocalSnapshot(storage).wrapAthletes(repo).list('profe');

    expect(first).toEqual({ data: overview, readAt: new Date(2026, 11, 22, 9).getTime() });
    expect(later).toEqual(first);
    expect(repo.list).toHaveBeenCalledTimes(1);
  });

  it('ATL-A7: al cambiar la fecha local la primera apertura vuelve a leer', async () => {
    const repo = server();
    const athletes = createLocalSnapshot(createMemoryStorage()).wrapAthletes(repo);
    at(22, 23);
    await athletes.list('profe');
    // Pasaron dos horas, no 24: alcanza con que sea otro día.
    at(23, 1);
    const next = await athletes.list('profe');

    expect(next.readAt).toBe(new Date(2026, 11, 23, 1).getTime());
    expect(repo.list).toHaveBeenCalledTimes(2);
  });

  it('ATL-A7: cada atleta se lee una vez por día, también al recargar', async () => {
    const storage = createMemoryStorage();
    const repo = server();
    const open = (uid: string) => createLocalSnapshot(storage).wrapAthletes(repo).load(uid);
    const first = await open('ana');
    await open('beto');
    at(22, 20);

    expect(await open('ana')).toEqual(first);
    expect(repo.load.mock.calls).toEqual([['ana'], ['beto']]);
    at(23, 8);
    await open('ana');
    expect(repo.load).toHaveBeenCalledTimes(3);
  });

  it('ATL-A7: dos pedidos a la vez hacen una sola lectura', async () => {
    const repo = server();
    const athletes = createLocalSnapshot(createMemoryStorage()).wrapAthletes(repo);
    const [a, b] = await Promise.all([athletes.list('profe'), athletes.list('profe')]);

    expect(a).toEqual(b);
    expect(repo.list).toHaveBeenCalledTimes(1);
  });

  it('ATL-A7: una lectura que falla no cuenta y la siguiente apertura reintenta', async () => {
    const repo = server();
    repo.list.mockRejectedValueOnce(new AppError('NETWORK'));
    const athletes = createLocalSnapshot(createMemoryStorage()).wrapAthletes(repo);

    await expect(athletes.list('profe')).rejects.toMatchObject({ code: 'NETWORK' });
    expect((await athletes.list('profe')).data).toEqual(overview);
  });

  it('ATL-A6: sin señal un día nuevo muestra la lectura anterior con su fecha', async () => {
    const repo = server();
    const athletes = createLocalSnapshot(createMemoryStorage()).wrapAthletes(repo);
    const list = await athletes.list('profe');
    const load = await athletes.load('ana');
    at(23, 9);
    repo.list.mockRejectedValue(new AppError('NETWORK'));
    repo.load.mockRejectedValue(new AppError('NETWORK'));

    expect(await athletes.list('profe')).toEqual(list);
    expect(await athletes.load('ana')).toEqual(load);
  });

  it('LEC-A1: con el cupo agotado muestra la lectura anterior, como sin señal', async () => {
    const repo = server();
    const athletes = createLocalSnapshot(createMemoryStorage()).wrapAthletes(repo);
    const list = await athletes.list('profe');
    at(23, 9);
    repo.list.mockRejectedValue(new AppError('QUOTA'));

    expect(await athletes.list('profe')).toEqual(list);
  });

  it('MEJ-A11: si el servidor lo niega, no se muestra la lectura anterior', async () => {
    const repo = server();
    const athletes = createLocalSnapshot(createMemoryStorage()).wrapAthletes(repo);
    await athletes.list('profe');
    at(23, 9);
    // Un permiso denegado (dejó de ser admin) llega como ERROR.
    repo.list.mockRejectedValue(new AppError('ERROR'));

    await expect(athletes.list('profe')).rejects.toMatchObject({ code: 'ERROR' });
  });

  it('ATL-A7: la lectura de un día nuevo borra los atletas guardados antes', async () => {
    const storage = createMemoryStorage();
    const repo = server();
    const athletes = createLocalSnapshot(storage).wrapAthletes(repo);
    await athletes.list('profe');
    await athletes.load('ana');
    await athletes.load('beto');
    expect(storage.length).toBe(3);
    at(23, 9);
    await athletes.list('profe');

    expect(storage.length).toBe(1);
  });

  it('MEJ-A8: clear borra la lista y los atletas guardados', async () => {
    const storage = createMemoryStorage();
    const snapshot = createLocalSnapshot(storage);
    const athletes = snapshot.wrapAthletes(server());
    await athletes.list('profe');
    await athletes.load('ana');
    snapshot.clear();

    expect(storage.length).toBe(0);
  });

  it('MEJ-A8: una lectura que llega después de cerrar sesión no se guarda', async () => {
    const storage = createMemoryStorage();
    const snapshot = createLocalSnapshot(storage);
    const reading = snapshot.wrapAthletes(server()).list('profe');
    snapshot.clear();
    await reading;

    expect(storage.length).toBe(0);
  });

  it('otra cuenta admin no recibe la lista guardada', async () => {
    const repo = server();
    const athletes = createLocalSnapshot(createMemoryStorage()).wrapAthletes(repo);
    await athletes.list('profe');
    await athletes.list('otro');

    expect(repo.list.mock.calls).toEqual([['profe'], ['otro']]);
  });

  it.each([
    ['LEC-A6: sin ejercicios', [ana]],
    ['ACC-A12: sin quién cargó el código', { athletes: [ana], exercises: [] }],
    ['ATL-A8: sin cuántos hay', { athletes: [ana], exercises: [], access: null }],
  ])('una lista guardada por una versión anterior se vuelve a leer; %s', async (_, data) => {
    const storage = createMemoryStorage();
    const old = { readAt: Date.now(), data };
    storage.setItem('rmdq:v2:profe:athletes', JSON.stringify(old));
    const repo = server();
    const athletes = createLocalSnapshot(storage).wrapAthletes(repo);

    expect((await athletes.list('profe')).data).toEqual(overview);
    // Y desde ahí vale para el resto del día.
    expect((await athletes.list('profe')).data).toEqual(overview);
    expect(repo.list).toHaveBeenCalledTimes(1);
  });

  it('sin almacenamiento o con una copia corrupta, lee del servidor', async () => {
    const repo = server();
    expect((await createLocalSnapshot(null).wrapAthletes(repo).list('profe')).data).toEqual(
      overview,
    );

    const storage = createMemoryStorage();
    storage.setItem('rmdq:v2:profe:athletes', '{"readAt":"hoy","data":[]}');
    const athletes = createLocalSnapshot(storage).wrapAthletes(repo);
    expect((await athletes.list('profe')).data).toEqual(overview);
  });
});
