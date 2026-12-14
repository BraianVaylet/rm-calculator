import { beforeEach, describe, expect, it } from 'vitest';
import type { AccountRepository, CatalogItem, CatalogRepository } from '../../data/ports';
import { DEFAULT_EXERCISES, slugify } from '../../domain/exercises';
import { nextEmission } from './dataContract';

// Contrato de CatalogRepository y AccountRepository.isAdmin (009 tech §2, DATA-9). Lo
// cumplen el fake en memoria y el adaptador de Firebase contra emuladores, con sesión
// del admin en `catalog`.

export type CatalogContractContext = {
  /** Catálogo con la sesión del admin. */
  catalog: CatalogRepository;
  account: AccountRepository;
  adminUid: string;
};

const BACK_SQ = { name: 'Back SQ', gimnastico: false, observacion: null };

export function runCatalogContract(label: string, make: () => Promise<CatalogContractContext>) {
  describe(`CatalogRepository · ${label}`, () => {
    let ctx: CatalogContractContext;
    beforeEach(async () => {
      ctx = await make();
    });

    const watchUntil = (predicate: (items: CatalogItem[]) => boolean) =>
      nextEmission<CatalogItem[]>(
        (onData, onError) => ctx.catalog.watch(onData, onError),
        predicate,
      ).then(({ value }) => value);

    it('ensureSeeded crea los 11 con ids slugify y la segunda vez no duplica', async () => {
      expect(await ctx.catalog.ensureSeeded()).toBe('created');
      const items = await watchUntil((all) => all.length >= DEFAULT_EXERCISES.length);
      expect(items.map((i) => i.id).sort()).toEqual(DEFAULT_EXERCISES.map(slugify).sort());
      expect(items.find((i) => i.id === 'back-sq')).toEqual({
        id: 'back-sq',
        name: 'Back SQ',
        gimnastico: false,
        observacion: null,
        deleted: false,
      });

      expect(await ctx.catalog.ensureSeeded()).toBe('existing');
      const again = await watchUntil(() => true);
      expect(again).toHaveLength(DEFAULT_EXERCISES.length);
    });

    it('dos precargas a la vez dejan 11, no 22', async () => {
      const results = await Promise.all([ctx.catalog.ensureSeeded(), ctx.catalog.ensureSeeded()]);
      expect(results.sort()).toEqual(['created', 'existing']);
      const items = await watchUntil((all) => all.length >= DEFAULT_EXERCISES.length);
      expect(items).toHaveLength(DEFAULT_EXERCISES.length);
    });

    it('create devuelve el id y el ítem se emite ordenado por nombre', async () => {
      const { value: snatch } = await ctx.catalog.create({
        name: ' Snatch ',
        gimnastico: false,
        observacion: 'Desde el piso',
      });
      const { value: back } = await ctx.catalog.create(BACK_SQ);
      const items = await watchUntil((all) => all.length === 2);
      expect(items).toEqual([
        { id: back, ...BACK_SQ, deleted: false },
        {
          id: snatch,
          name: 'Snatch',
          gimnastico: false,
          observacion: 'Desde el piso',
          deleted: false,
        },
      ]);
    });

    it('create valida como VALIDATION y no escribe', async () => {
      await expect(
        ctx.catalog.create({ name: '', gimnastico: false, observacion: null }),
      ).rejects.toMatchObject({ code: 'VALIDATION' });
      const items = await watchUntil(() => true);
      expect(items).toEqual([]);
    });

    it('update cambia solo lo que trae', async () => {
      const { value: id } = await ctx.catalog.create(BACK_SQ);
      const { synced } = await ctx.catalog.update(id, {
        name: 'Back Squat',
        observacion: 'Barra alta',
      });
      await synced;
      const [item] = await watchUntil((all) => all[0]?.name === 'Back Squat');
      expect(item).toEqual({
        id,
        name: 'Back Squat',
        gimnastico: false,
        observacion: 'Barra alta',
        deleted: false,
      });
    });

    it('remove es lógico: el ítem sigue con deleted: true', async () => {
      const { value: id } = await ctx.catalog.create(BACK_SQ);
      const { synced } = await ctx.catalog.remove(id);
      await synced;
      const items = await watchUntil((all) => all[0]?.deleted === true);
      expect(items).toEqual([{ id, ...BACK_SQ, deleted: true }]);
    });

    it('isAdmin: true para el admin, false para quien no está en admins', async () => {
      expect(await ctx.account.isAdmin(ctx.adminUid)).toBe(true);
      expect(await ctx.account.isAdmin('nadie')).toBe(false);
    });
  });
}
