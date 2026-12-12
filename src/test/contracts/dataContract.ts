import { beforeEach, describe, expect, it } from 'vitest';
import type {
  AccountRepository,
  CreateExerciseInput,
  ExerciseDetail,
  ExercisesRepository,
  SnapshotMeta,
  Unsubscribe,
} from '../../data/ports';
import { DEFAULT_EXERCISES, DEFAULT_RM_KG } from '../../domain/exercises';
import type { ExerciseListItem } from '../../domain/models';

// Contrato de AccountRepository y ExercisesRepository (000 tech §2, 003 y 004
// tech). Lo cumplen el fake en memoria y, desde DATA-5/DATA-6, los adaptadores de
// Firebase contra emuladores: cada implementación llama a runDataContract.

export type DataContractContext = {
  account: AccountRepository;
  /** Repositorio de ejercicios del usuario `uid` (con sesión en el adaptador real). */
  exercises: ExercisesRepository;
  uid: string;
};

const TODAY = '2026-06-10';

type Subscribe<T> = (
  onData: (value: T, meta: SnapshotMeta) => void,
  onError: (error: unknown) => void,
) => Unsubscribe;

/** Espera la primera emisión que cumpla `predicate` y se desuscribe. */
export function nextEmission<T>(
  subscribe: Subscribe<T>,
  predicate: (value: T, meta: SnapshotMeta) => boolean = () => true,
  timeoutMs = 4000,
): Promise<{ value: T; meta: SnapshotMeta }> {
  return new Promise((resolve, reject) => {
    let done = false;
    let unsubscribe: Unsubscribe | undefined;
    const finish = (fn: () => void) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      // La primera emisión puede llegar antes de que subscribe devuelva.
      queueMicrotask(() => unsubscribe?.());
      fn();
    };
    const timer = setTimeout(
      () => finish(() => reject(new Error('Sin una emisión que cumpla la condición'))),
      timeoutMs,
    );
    unsubscribe = subscribe(
      (value, meta) => {
        if (predicate(value, meta)) finish(() => resolve({ value, meta }));
      },
      (error) => finish(() => reject(error)),
    );
    if (done) unsubscribe();
  });
}

const list = (repo: ExercisesRepository, predicate?: (items: ExerciseListItem[]) => boolean) =>
  nextEmission<ExerciseListItem[]>((d, e) => repo.watchList(d, e), predicate).then((r) => r.value);

const detail = (
  repo: ExercisesRepository,
  id: string,
  predicate?: (d: ExerciseDetail | null) => boolean,
) =>
  nextEmission<ExerciseDetail | null>((d, e) => repo.watchDetail(id, d, e), predicate).then(
    (r) => r.value,
  );

/** Como `detail`, pero solo con todo confirmado por el servidor (meta.pending = false). */
const confirmedDetail = (
  repo: ExercisesRepository,
  id: string,
  predicate: (d: ExerciseDetail | null) => boolean,
) =>
  nextEmission<ExerciseDetail | null>(
    (d, e) => repo.watchDetail(id, d, e),
    (value, meta) => !meta.pending && predicate(value),
  ).then((r) => r.value);

const backSquat = (overrides: Partial<CreateExerciseInput> = {}): CreateExerciseInput => ({
  name: 'Back squat',
  gimnastico: false,
  observacion: null,
  dolor: false,
  entry: { rmKg: 100, date: '2026-01-10', comment: null },
  ...overrides,
});

export function runDataContract(label: string, setup: () => Promise<DataContractContext>) {
  describe(`contrato de datos · ${label}`, () => {
    let ctx: DataContractContext;
    beforeEach(async () => {
      ctx = await setup();
    });

    describe('AccountRepository', () => {
      it('una cuenta sin precarga no tiene perfil', async () => {
        expect(await ctx.account.getProfile(ctx.uid)).toBeNull();
      });

      it('ensureSeeded crea el perfil y los 11 ejercicios con 20 kg de hoy (EJE-A1)', async () => {
        expect(await ctx.account.ensureSeeded(ctx.uid, 'Atleta', TODAY)).toBe('created');
        expect(await ctx.account.getProfile(ctx.uid)).toEqual({ alias: 'Atleta' });
        const items = await list(ctx.exercises, (i) => i.length === DEFAULT_EXERCISES.length);
        expect(items.map((i) => i.name).sort()).toEqual([...DEFAULT_EXERCISES].sort());
        for (const item of items) {
          expect(item).toMatchObject({
            gimnastico: false,
            observacion: null,
            dolor: false,
            currentRm: { rmKg: DEFAULT_RM_KG, date: TODAY },
            currentReps: null,
          });
        }
      });

      it('ensureSeeded es idempotente, también con dos llamadas en paralelo (EJE-A2)', async () => {
        const results = await Promise.all([
          ctx.account.ensureSeeded(ctx.uid, 'Atleta', TODAY),
          ctx.account.ensureSeeded(ctx.uid, 'Atleta', TODAY),
        ]);
        expect(results.sort()).toEqual(['created', 'existing']);
        expect(await ctx.account.ensureSeeded(ctx.uid, 'Otro', TODAY)).toBe('existing');
        expect(await ctx.account.getProfile(ctx.uid)).toEqual({ alias: 'Atleta' });
        const items = await list(ctx.exercises, (i) => i.length > 0);
        expect(items).toHaveLength(DEFAULT_EXERCISES.length);
      });

      it('deleteAllData borra perfil, ejercicios y registros', async () => {
        await ctx.account.ensureSeeded(ctx.uid, 'Atleta', TODAY);
        await ctx.account.deleteAllData(ctx.uid);
        expect(await ctx.account.getProfile(ctx.uid)).toBeNull();
        expect(await list(ctx.exercises, (i) => i.length === 0)).toEqual([]);
      });
    });

    describe('ExercisesRepository', () => {
      it('create devuelve un id y el ejercicio aparece en la lista y el detalle', async () => {
        const { value: id, synced } = await ctx.exercises.create(
          backSquat({ entry: { rmKg: 72.5, date: '2026-06-10', comment: ' con cinturón ' } }),
        );
        expect(typeof id).toBe('string');
        expect(id).not.toBe('');
        await expect(synced).resolves.toBeUndefined();

        const [item] = await list(ctx.exercises, (i) => i.length === 1);
        expect(item).toEqual({
          id,
          name: 'Back squat',
          gimnastico: false,
          observacion: null,
          dolor: false,
          currentRm: { rmKg: 72.5, date: '2026-06-10' },
          currentReps: null,
        });
        const d = await detail(ctx.exercises, id, (x) => x != null);
        expect(d).toMatchObject({ id, name: 'Back squat', gimnastico: false });
        expect(typeof d?.createdAt).toBe('number');
        expect(d?.entries).toHaveLength(1);
        expect(d?.entries[0]).toMatchObject({
          rmKg: 72.5,
          reps: null,
          date: '2026-06-10',
          comment: 'con cinturón',
        });
      });

      it('la lista viene ordenada por nombre sin importar mayúsculas ni acentos (EJE-A4)', async () => {
        for (const name of ['snatch', 'Back SQ', 'Ábdominales', 'clean']) {
          await ctx.exercises.create(backSquat({ name }));
        }
        const items = await list(ctx.exercises, (i) => i.length === 4);
        expect(items.map((i) => i.name)).toEqual(['Ábdominales', 'Back SQ', 'clean', 'snatch']);
      });

      it('create valida: rechaza con VALIDATION y no escribe nada', async () => {
        await expect(ctx.exercises.create(backSquat({ name: '  ' }))).rejects.toMatchObject({
          code: 'VALIDATION',
          fields: expect.objectContaining({ name: expect.any(Array) }),
        });
        await expect(
          ctx.exercises.create(backSquat({ entry: { rmKg: null, date: TODAY } })),
        ).rejects.toMatchObject({
          code: 'VALIDATION',
          fields: expect.objectContaining({ 'entry.rmKg': ['Ingresá un número mayor a 0'] }),
        });
        expect(await list(ctx.exercises)).toEqual([]);
      });

      it('un gimnástico guarda reps (opcionales) y nunca kg', async () => {
        const { value: id } = await ctx.exercises.create(
          backSquat({ name: 'Muscle-up', gimnastico: true, entry: { rmKg: 50, date: TODAY } }),
        );
        const d = await detail(ctx.exercises, id, (x) => x != null);
        expect(d?.entries[0]).toMatchObject({ rmKg: null, reps: null });
        const [item] = await list(ctx.exercises, (i) => i.length === 1);
        expect(item).toMatchObject({ currentRm: null, currentReps: null });

        await ctx.exercises.addEntry(id, { reps: 12, date: '2026-06-11' });
        const [after] = await list(ctx.exercises, (i) => i[0]?.currentReps != null);
        expect(after?.currentReps).toEqual({ reps: 12, date: '2026-06-11' });
      });

      it('rename cambia el nombre y valida', async () => {
        const { value: id } = await ctx.exercises.create(backSquat());
        await ctx.exercises.rename(id, '  Front squat ');
        expect((await detail(ctx.exercises, id, (x) => x?.name !== 'Back squat'))?.name).toBe(
          'Front squat',
        );
        await expect(ctx.exercises.rename(id, '')).rejects.toMatchObject({ code: 'VALIDATION' });
      });

      it('updateMeta guarda los tres campos y cambiar el modo no toca registros ni current (EJE-A16)', async () => {
        const { value: id } = await ctx.exercises.create(backSquat());
        await ctx.exercises.updateMeta(id, {
          gimnastico: true,
          observacion: '  Cuidar rodilla ',
          dolor: true,
        });
        const d = await detail(ctx.exercises, id, (x) => x?.gimnastico === true);
        expect(d).toMatchObject({ gimnastico: true, observacion: 'Cuidar rodilla', dolor: true });
        expect(d?.entries[0]).toMatchObject({ rmKg: 100, reps: null });
        const [item] = await list(ctx.exercises, (i) => i[0]?.gimnastico === true);
        expect(item?.currentRm).toEqual({ rmKg: 100, date: '2026-01-10' });

        await ctx.exercises.updateMeta(id, { gimnastico: true, observacion: ' ', dolor: true });
        expect((await detail(ctx.exercises, id, (x) => x?.observacion === null))?.observacion).toBe(
          null,
        );
      });

      it('addEntry: uno más nuevo pasa a ser el vigente; uno más viejo no cambia current (REG-A7)', async () => {
        const { value: id } = await ctx.exercises.create(backSquat());
        const { value: newer } = await ctx.exercises.addEntry(id, {
          rmKg: 110,
          date: '2026-03-01',
        });
        expect(typeof newer).toBe('string');
        await ctx.exercises.addEntry(id, { rmKg: 90, date: '2025-12-01' });

        const d = await detail(ctx.exercises, id, (x) => x?.entries.length === 3);
        expect(d?.entries.map((e) => e.rmKg)).toEqual([110, 100, 90]);
        expect(d?.entries[0]?.id).toBe(newer);
        const [item] = await list(ctx.exercises, (i) => i[0]?.currentRm?.rmKg === 110);
        expect(item?.currentRm).toEqual({ rmKg: 110, date: '2026-03-01' });
      });

      it('a igual fecha, el último cargado queda primero', async () => {
        const { value: id } = await ctx.exercises.create(backSquat());
        await ctx.exercises.addEntry(id, { rmKg: 105, date: '2026-01-10' });
        const d = await detail(ctx.exercises, id, (x) => x?.entries.length === 2);
        expect(d?.entries.map((e) => e.rmKg)).toEqual([105, 100]);
      });

      it('addEntry valida según el modo', async () => {
        const { value: id } = await ctx.exercises.create(backSquat());
        await expect(ctx.exercises.addEntry(id, { reps: 5, date: TODAY })).rejects.toMatchObject({
          code: 'VALIDATION',
          fields: { rmKg: ['Ingresá un número mayor a 0'] },
        });
        await expect(
          ctx.exercises.addEntry(id, { rmKg: 100, date: '2026-02-30' }),
        ).rejects.toMatchObject({ code: 'VALIDATION', fields: { date: ['Fecha inexistente'] } });
      });

      it('updateEntry recalcula current y conserva el createdAt del registro', async () => {
        const { value: id } = await ctx.exercises.create(backSquat());
        const { value: entryId } = await ctx.exercises.addEntry(id, {
          rmKg: 110,
          date: '2026-03-01',
        });
        // Confirmado: mientras el alta está pendiente, createdAt es una estimación local.
        const before = await confirmedDetail(ctx.exercises, id, (x) => x?.entries.length === 2);
        const createdAt = before?.entries.find((e) => e.id === entryId)?.createdAt;

        await ctx.exercises.updateEntry(id, entryId, {
          rmKg: 112.5,
          date: '2025-06-01',
          comment: 'movido',
        });
        const d = await confirmedDetail(ctx.exercises, id, (x) => x?.entries[0]?.id !== entryId);
        expect(d?.entries.map((e) => e.rmKg)).toEqual([100, 112.5]);
        expect(d?.entries[1]).toMatchObject({ id: entryId, comment: 'movido', createdAt });
        const [item] = await list(ctx.exercises, (i) => i[0]?.currentRm?.rmKg === 100);
        expect(item?.currentRm).toEqual({ rmKg: 100, date: '2026-01-10' });
      });

      it('removeEntry recalcula current al borrar el vigente', async () => {
        const { value: id } = await ctx.exercises.create(backSquat());
        const { value: entryId } = await ctx.exercises.addEntry(id, {
          rmKg: 110,
          date: '2026-03-01',
        });
        await list(ctx.exercises, (i) => i[0]?.currentRm?.rmKg === 110);
        await ctx.exercises.removeEntry(id, entryId);
        const d = await detail(ctx.exercises, id, (x) => x?.entries.length === 1);
        expect(d?.entries[0]?.rmKg).toBe(100);
        const [item] = await list(ctx.exercises, (i) => i[0]?.currentRm?.rmKg === 100);
        expect(item?.currentRm).toEqual({ rmKg: 100, date: '2026-01-10' });
      });

      it('removeEntry del único registro rechaza LAST_ENTRY sin borrar (REG-A14)', async () => {
        const { value: id } = await ctx.exercises.create(backSquat());
        const only = await detail(ctx.exercises, id, (x) => x != null);
        const entryId = only?.entries[0]?.id ?? '';
        await expect(ctx.exercises.removeEntry(id, entryId)).rejects.toMatchObject({
          code: 'LAST_ENTRY',
        });
        expect((await detail(ctx.exercises, id))?.entries).toHaveLength(1);
      });

      it('remove borra el ejercicio: la lista lo pierde y el detalle emite null', async () => {
        const { value: id } = await ctx.exercises.create(backSquat());
        await ctx.exercises.addEntry(id, { rmKg: 110, date: '2026-03-01' });
        await ctx.exercises.remove(id);
        expect(await list(ctx.exercises, (i) => i.length === 0)).toEqual([]);
        expect(await detail(ctx.exercises, id)).toBeNull();
      });

      it('watchDetail de un id inexistente emite null', async () => {
        expect(await detail(ctx.exercises, 'no-existe')).toBeNull();
      });

      it('un observador ya suscripto ve la confirmación: meta.pending vuelve a false', async () => {
        // El adaptador real tiene que emitir también cambios de metadatos
        // (includeMetadataChanges), no solo cambios de datos.
        const confirmed = nextEmission<ExerciseListItem[]>(
          (d, e) => ctx.exercises.watchList(d, e),
          (items, meta) => items.length === 1 && !meta.pending,
        );
        const { synced } = await ctx.exercises.create(backSquat());
        await synced;
        expect((await confirmed).meta).toEqual({ pending: false });
      });
    });
  });
}
