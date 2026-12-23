import { beforeEach, describe, expect, it } from 'vitest';
import type {
  AccountRepository,
  CreateExerciseInput,
  ExerciseDetail,
  ExercisesRepository,
  SerieInput,
  SnapshotMeta,
  Unsubscribe,
} from '../../data/ports';
import type { CatalogItem, ExerciseListItem } from '../../domain/models';

// Contrato de AccountRepository y ExercisesRepository (000 tech §2, 003 y 004
// tech). Lo cumplen el fake en memoria y, desde DATA-5/DATA-6, los adaptadores de
// Firebase contra emuladores: cada implementación llama a runDataContract.

export type DataContractContext = {
  account: AccountRepository;
  /** Repositorio de ejercicios del usuario `uid` (con sesión en el adaptador real). */
  exercises: ExercisesRepository;
  uid: string;
  /**
   * Crea o reemplaza un ítem del catálogo como lo haría el profe, sin pasar por el
   * repositorio del atleta (en el emulador, saltando las reglas).
   */
  putCatalogItem(item: CatalogItem): Promise<void>;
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
    // Para el mensaje si vence: cuántas emisiones hubo y cuál fue la última.
    let seen = 0;
    let last: { value: T; meta: SnapshotMeta } | undefined;
    const finish = (fn: () => void) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      // La primera emisión puede llegar antes de que subscribe devuelva.
      queueMicrotask(() => unsubscribe?.());
      fn();
    };
    const timer = setTimeout(
      () =>
        finish(() =>
          reject(
            new Error(
              `Sin una emisión que cumpla la condición (${seen} emisiones; última: ${JSON.stringify(last)})`,
            ),
          ),
        ),
      timeoutMs,
    );
    unsubscribe = subscribe(
      (value, meta) => {
        seen += 1;
        last = { value, meta };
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

      it('ensureSeeded crea solo el perfil: ningún ejercicio propio (EJE-A1)', async () => {
        expect(await ctx.account.ensureSeeded(ctx.uid, 'Atleta', TODAY)).toBe('created');
        expect(await ctx.account.getProfile(ctx.uid)).toEqual({
          alias: 'Atleta',
          createdAt: expect.any(Number),
        });
        expect(await list(ctx.exercises)).toEqual([]);
      });

      it('una cuenta nueva ve el catálogo del profe y ningún propio (EJE-A1)', async () => {
        await ctx.putCatalogItem({
          id: 'back-sq',
          name: 'Back SQ',
          gimnastico: false,
          observacion: null,
          deleted: false,
        });
        await ctx.account.ensureSeeded(ctx.uid, 'Atleta', TODAY);
        const items = await list(ctx.exercises, (i) => i.length > 0);
        expect(items.map((i) => [i.id, i.source, i.currentRm, i.addedAt])).toEqual([
          ['back-sq', 'catalog', null, expect.any(Number)],
        ]);
      });

      it('ensureSeeded es idempotente, también con dos llamadas en paralelo (EJE-A2)', async () => {
        const results = await Promise.all([
          ctx.account.ensureSeeded(ctx.uid, 'Atleta', TODAY),
          ctx.account.ensureSeeded(ctx.uid, 'Atleta', TODAY),
        ]);
        expect(results.sort()).toEqual(['created', 'existing']);
        expect(await ctx.account.ensureSeeded(ctx.uid, 'Otro', TODAY)).toBe('existing');
        expect(await ctx.account.getProfile(ctx.uid)).toEqual({
          alias: 'Atleta',
          createdAt: expect.any(Number),
        });
        expect(await list(ctx.exercises)).toEqual([]);
      });

      it('deleteAllData borra perfil, propios, vínculos y registros; el catálogo queda', async () => {
        await ctx.putCatalogItem({
          id: 'back-sq',
          name: 'Back SQ',
          gimnastico: false,
          observacion: null,
          deleted: false,
        });
        await ctx.account.ensureSeeded(ctx.uid, 'Atleta', TODAY);
        await ctx.exercises.create(backSquat({ name: 'Curl' }));
        const { synced } = await ctx.exercises.addEntry('back-sq', { rmKg: 100, date: TODAY });
        await synced;
        await list(ctx.exercises, (i) => i.length === 2 && i[0]?.currentRm != null);

        await ctx.account.deleteAllData(ctx.uid);
        expect(await ctx.account.getProfile(ctx.uid)).toBeNull();
        const items = await list(ctx.exercises, (i) => i.length === 1 && i[0]?.currentRm === null);
        expect(items.map((i) => [i.id, i.source])).toEqual([['back-sq', 'catalog']]);
        expect((await detail(ctx.exercises, 'back-sq', (x) => x != null))?.entries).toEqual([]);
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
          source: 'own',
          orphaned: false,
          addedAt: null,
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

    describe('series de un RM (018 tech §5)', () => {
      const serie = (fields: Partial<SerieInput> = {}): SerieInput => ({
        reps: 5,
        kg: 80,
        date: '2026-01-12',
        ...fields,
      });
      /** Un ejercicio con un RM de 100 kg: `[id, entryId]`. */
      const withRm = async () => {
        const { value: id } = await ctx.exercises.create(backSquat());
        const d = await detail(ctx.exercises, id, (x) => x != null);
        return [id, d?.entries[0]?.id ?? ''] as const;
      };
      const seriesOf = (d: ExerciseDetail | null) =>
        (d?.entries ?? []).map((e) => e.series.map((s) => [s.reps, s.kg]));
      const withSeries = (id: string, ...counts: number[]) =>
        detail(
          ctx.exercises,
          id,
          (d) => d?.entries.map((e) => e.series.length).join() === counts.join(),
        );

      it('un RM arranca sin series; las que se agregan quedan en el orden de carga', async () => {
        const [id, entryId] = await withRm();
        expect(seriesOf(await detail(ctx.exercises, id))).toEqual([[]]);

        const { value: first } = await ctx.exercises.addSerie(id, entryId, serie());
        await ctx.exercises.addSerie(id, entryId, serie({ reps: 3, kg: 90.5, date: '2026-01-11' }));

        const d = await withSeries(id, 2);
        expect(d?.entries[0]?.series).toEqual([
          { id: first, reps: 5, kg: 80, date: '2026-01-12' },
          { id: expect.any(String), reps: 3, kg: 90.5, date: '2026-01-11' },
        ]);
      });

      it('dos iguales son dos series, y borrar una deja la otra', async () => {
        const [id, entryId] = await withRm();
        const { value: first } = await ctx.exercises.addSerie(id, entryId, serie());
        const { value: second } = await ctx.exercises.addSerie(id, entryId, serie());
        expect(second).not.toBe(first);
        await withSeries(id, 2);

        await ctx.exercises.removeSerie(id, entryId, { ...serie(), id: first });

        const d = await withSeries(id, 1);
        expect(d?.entries[0]?.series.map((s) => s.id)).toEqual([second]);

        // Otra vez la misma, como si se hubiera borrado también en otro dispositivo.
        const again = await ctx.exercises.removeSerie(id, entryId, { ...serie(), id: first });
        await expect(again.synced).resolves.toBeUndefined();
        const after = await confirmedDetail(ctx.exercises, id, (x) => x != null);
        expect(after?.entries[0]?.series.map((s) => s.id)).toEqual([second]);
      });

      it('no cambian el RM vigente ni el orden del historial', async () => {
        const [id, entryId] = await withRm();
        await ctx.exercises.addSerie(id, entryId, serie({ kg: 200, date: '2026-05-01' }));
        await withSeries(id, 1);
        const [item] = await list(ctx.exercises);
        expect(item?.currentRm).toEqual({ rmKg: 100, date: '2026-01-10' });
      });

      it('un RM nuevo arranca vacío y el anterior conserva las suyas; al borrarlo, vuelve con ellas', async () => {
        const [id, entryId] = await withRm();
        await ctx.exercises.addSerie(id, entryId, serie());
        await withSeries(id, 1);
        const { value: next } = await ctx.exercises.addEntry(id, {
          rmKg: 110,
          date: '2026-03-01',
        });
        expect(seriesOf(await withSeries(id, 0, 1))).toEqual([[], [[5, 80]]]);

        await ctx.exercises.removeEntry(id, next);

        const d = await withSeries(id, 1);
        expect(d?.entries[0]).toMatchObject({ id: entryId, rmKg: 100 });
      });

      it('SER-A14: editar el RM no toca sus series', async () => {
        const [id, entryId] = await withRm();
        await ctx.exercises.addSerie(id, entryId, serie());
        await withSeries(id, 1);
        await ctx.exercises.updateEntry(id, entryId, { rmKg: 102, date: '2026-01-10' });
        const d = await detail(ctx.exercises, id, (x) => x?.entries[0]?.rmKg === 102);
        expect(seriesOf(d)).toEqual([[[5, 80]]]);
      });

      it('valida antes de escribir, con el error de cada campo', async () => {
        const [id, entryId] = await withRm();
        await expect(
          ctx.exercises.addSerie(id, entryId, { reps: 0, kg: 0, date: '2026-02-30' }),
        ).rejects.toMatchObject({
          code: 'VALIDATION',
          fields: {
            reps: ['Ingresá un número entero mayor a 0'],
            kg: ['Ingresá un número mayor a 0'],
            date: ['Fecha inexistente'],
          },
        });
        expect(seriesOf(await detail(ctx.exercises, id))).toEqual([[]]);
      });

      it('en uno del catálogo funcionan igual', async () => {
        await ctx.putCatalogItem({
          id: 'back-sq',
          name: 'Back SQ',
          gimnastico: false,
          observacion: null,
          deleted: false,
        });
        const { value: entryId } = await ctx.exercises.addEntry('back-sq', {
          rmKg: 100,
          date: '2026-01-10',
        });
        const { value: serieId, synced } = await ctx.exercises.addSerie(
          'back-sq',
          entryId,
          serie(),
        );
        await synced;
        await withSeries('back-sq', 1);
        await (await ctx.exercises.removeSerie('back-sq', entryId, { ...serie(), id: serieId }))
          .synced;
        await withSeries('back-sq', 0);
      });
    });

    describe('ExercisesRepository con el catálogo del profe (DATA-10)', () => {
      const catalogItem = (overrides: Partial<CatalogItem> = {}): CatalogItem => ({
        id: 'back-sq',
        name: 'Back SQ',
        gimnastico: false,
        observacion: 'Barra alta',
        deleted: false,
        ...overrides,
      });
      const sinRm = (items: ExerciseListItem[]) =>
        items.find((i) => i.id === 'back-sq')?.currentRm === null;

      it('la lista suma el catálogo a los propios; sin marcas no hay vigente', async () => {
        await ctx.putCatalogItem(catalogItem());
        await ctx.exercises.create(backSquat({ name: 'Curl' }));
        const items = await list(ctx.exercises, (i) => i.length === 2);
        expect(items.map((i) => [i.name, i.source])).toEqual([
          ['Back SQ', 'catalog'],
          ['Curl', 'own'],
        ]);
        expect(items[0]).toEqual({
          id: 'back-sq',
          name: 'Back SQ',
          gimnastico: false,
          observacion: 'Barra alta',
          dolor: false,
          currentRm: null,
          currentReps: null,
          source: 'catalog',
          orphaned: false,
          addedAt: expect.any(Number),
        });
        expect(items[1]).toMatchObject({ source: 'own', orphaned: false });
      });

      it('lo que cambia el profe llega a la suscripción del atleta (CAT-A12)', async () => {
        await ctx.putCatalogItem(catalogItem());
        await list(ctx.exercises, (i) => i.length === 1);
        const renamed = list(ctx.exercises, (i) => i[0]?.name === 'Sentadilla trasera');
        await ctx.putCatalogItem(catalogItem({ name: 'Sentadilla trasera', gimnastico: true }));
        expect((await renamed)[0]).toMatchObject({ gimnastico: true, source: 'catalog' });
      });

      it('el detalle de uno sin marcas sale del catálogo, sin registros', async () => {
        await ctx.putCatalogItem(catalogItem());
        const d = await detail(ctx.exercises, 'back-sq', (x) => x != null);
        expect(d).toMatchObject({
          id: 'back-sq',
          name: 'Back SQ',
          gimnastico: false,
          observacion: 'Barra alta',
          dolor: false,
          entries: [],
          source: 'catalog',
          orphaned: false,
        });
        expect(typeof d?.createdAt).toBe('number');
      });

      it('registrar, editar y borrar marcas funciona; el primer registro crea el vínculo (CAT-A9)', async () => {
        await ctx.putCatalogItem(catalogItem());
        const { value: first } = await ctx.exercises.addEntry('back-sq', {
          rmKg: 100,
          date: '2026-01-10',
        });
        const [item] = await list(ctx.exercises, (i) => i[0]?.currentRm != null);
        expect(item).toMatchObject({
          source: 'catalog',
          currentRm: { rmKg: 100, date: '2026-01-10' },
        });

        await ctx.exercises.updateEntry('back-sq', first, { rmKg: 105, date: '2026-01-10' });
        const { value: second } = await ctx.exercises.addEntry('back-sq', {
          rmKg: 110,
          date: '2026-03-01',
        });
        const d = await detail(ctx.exercises, 'back-sq', (x) => x?.entries.length === 2);
        expect(d?.entries.map((e) => e.rmKg)).toEqual([110, 105]);

        await ctx.exercises.removeEntry('back-sq', second);
        await list(ctx.exercises, (i) => i[0]?.currentRm?.rmKg === 105);
      });

      it('se puede borrar el único registro: el ejercicio sigue, sin vigente (DATA-10)', async () => {
        await ctx.putCatalogItem(catalogItem());
        const { value: only } = await ctx.exercises.addEntry('back-sq', {
          rmKg: 100,
          date: TODAY,
        });
        await list(ctx.exercises, (i) => i[0]?.currentRm != null);
        const { synced } = await ctx.exercises.removeEntry('back-sq', only);
        await synced;
        expect(await list(ctx.exercises, sinRm)).toHaveLength(1);
        expect(
          (await detail(ctx.exercises, 'back-sq', (x) => x?.entries.length === 0))?.entries,
        ).toEqual([]);
      });

      it('un gimnástico del catálogo guarda reps y nunca kg', async () => {
        await ctx.putCatalogItem(
          catalogItem({ id: 'dominadas', name: 'Dominadas', gimnastico: true }),
        );
        await ctx.exercises.addEntry('dominadas', { rmKg: 50, reps: 12, date: TODAY });
        const [item] = await list(ctx.exercises, (i) => i[0]?.currentReps != null);
        expect(item).toMatchObject({ currentRm: null, currentReps: { reps: 12, date: TODAY } });
      });

      it('borrado por el profe sin marcas: no aparece y el detalle es null (DATA-10)', async () => {
        await ctx.putCatalogItem(catalogItem({ deleted: true }));
        await ctx.exercises.create(backSquat({ name: 'Curl' }));
        const items = await list(ctx.exercises, (i) => i.length === 1);
        expect(items[0]?.name).toBe('Curl');
        expect(await detail(ctx.exercises, 'back-sq')).toBeNull();
      });

      it('borrado por el profe con marcas: queda huérfano en la lista y el detalle (DATA-10)', async () => {
        await ctx.putCatalogItem(catalogItem());
        await ctx.exercises.addEntry('back-sq', { rmKg: 100, date: TODAY });
        await list(ctx.exercises, (i) => i[0]?.currentRm != null);
        await ctx.putCatalogItem(catalogItem({ deleted: true }));
        const [item] = await list(ctx.exercises, (i) => i[0]?.orphaned === true);
        expect(item).toMatchObject({ id: 'back-sq', currentRm: { rmKg: 100, date: TODAY } });
        const d = await detail(ctx.exercises, 'back-sq', (x) => x?.orphaned === true);
        expect(d).toMatchObject({ name: 'Back SQ', source: 'catalog', entries: [{ rmKg: 100 }] });
      });

      it('borrar la única marca de un huérfano lo saca de la lista (DATA-10)', async () => {
        await ctx.putCatalogItem(catalogItem());
        const { value: only } = await ctx.exercises.addEntry('back-sq', { rmKg: 100, date: TODAY });
        await ctx.putCatalogItem(catalogItem({ deleted: true }));
        await list(ctx.exercises, (i) => i[0]?.orphaned === true);
        const { synced } = await ctx.exercises.removeEntry('back-sq', only);
        await synced;
        expect(await list(ctx.exercises, (i) => i.length === 0)).toEqual([]);
        expect(await detail(ctx.exercises, 'back-sq')).toBeNull();
      });

      it('keepOrphan lo vuelve propio con nombre, modo, observación y marcas (DATA-10)', async () => {
        await ctx.putCatalogItem(catalogItem({ gimnastico: true }));
        await ctx.exercises.addEntry('back-sq', { reps: 8, date: TODAY });
        await ctx.putCatalogItem(catalogItem({ gimnastico: true, deleted: true }));
        await list(ctx.exercises, (i) => i[0]?.orphaned === true);

        const { synced } = await ctx.exercises.keepOrphan('back-sq');
        await synced;
        const [item] = await list(ctx.exercises, (i) => i[0]?.source === 'own');
        expect(item).toEqual({
          id: 'back-sq',
          name: 'Back SQ',
          gimnastico: true,
          observacion: 'Barra alta',
          dolor: false,
          currentRm: null,
          currentReps: { reps: 8, date: TODAY },
          source: 'own',
          orphaned: false,
          addedAt: null,
        });
        // Ya es propio: se edita como cualquiera.
        await ctx.exercises.rename('back-sq', 'Sentadilla');
        await list(ctx.exercises, (i) => i[0]?.name === 'Sentadilla');
      });

      it('keepOrphan sobre uno que el profe no borró rechaza sin escribir', async () => {
        await ctx.putCatalogItem(catalogItem());
        await ctx.exercises.addEntry('back-sq', { rmKg: 100, date: TODAY });
        await expect(ctx.exercises.keepOrphan('back-sq')).rejects.toMatchObject({ code: 'ERROR' });
        const [item] = await list(ctx.exercises, (i) => i.length === 1);
        expect(item?.source).toBe('catalog');
      });

      it('rename y updateMeta sobre uno del catálogo rechazan con CATALOG_READ_ONLY', async () => {
        await ctx.putCatalogItem(catalogItem());
        await expect(ctx.exercises.rename('back-sq', 'Otro')).rejects.toMatchObject({
          code: 'CATALOG_READ_ONLY',
        });
        await expect(
          ctx.exercises.updateMeta('back-sq', { gimnastico: true, observacion: null, dolor: true }),
        ).rejects.toMatchObject({ code: 'CATALOG_READ_ONLY' });
        expect((await detail(ctx.exercises, 'back-sq', (x) => x != null))?.name).toBe('Back SQ');
      });

      it('remove borra las marcas del atleta pero no el ejercicio del catálogo (DATA-10)', async () => {
        await ctx.putCatalogItem(catalogItem());
        await ctx.exercises.addEntry('back-sq', { rmKg: 100, date: TODAY });
        await ctx.exercises.addEntry('back-sq', { rmKg: 110, date: TODAY });
        await list(ctx.exercises, (i) => i[0]?.currentRm?.rmKg === 110);
        const { synced } = await ctx.exercises.remove('back-sq');
        await synced;
        expect(await list(ctx.exercises, sinRm)).toHaveLength(1);
        expect(
          (await detail(ctx.exercises, 'back-sq', (x) => x?.entries.length === 0))?.source,
        ).toBe('catalog');
      });
    });
  });
}
