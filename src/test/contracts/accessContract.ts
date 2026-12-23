import { beforeEach, describe, expect, it } from 'vitest';
import type { AccessRepository, AccountRepository } from '../../data/ports';

// Contrato de AccessRepository y del alias (016 tech §5). Lo cumplen el fake en memoria y el
// adaptador de Firebase contra emuladores. La cuenta es del profe **y** tiene perfil: así la
// misma sesión publica y carga el código. Quién puede hacer cada cosa lo prueban las reglas.

export type AccessContractContext = {
  account: AccountRepository;
  access: AccessRepository;
  /** Admin con perfil creado. */
  uid: string;
};

const TODAY = '2026-06-10';

export function runAccessContract(label: string, setup: () => Promise<AccessContractContext>) {
  describe(`contrato del código de acceso · ${label}`, () => {
    let ctx: AccessContractContext;
    beforeEach(async () => {
      ctx = await setup();
      await ctx.account.ensureSeeded(ctx.uid, 'Atleta', TODAY);
    });

    const status = () => ctx.access.status(ctx.uid);
    const publish = (code: string, message?: string) =>
      ctx.access.publish(message === undefined ? { code } : { code, message });

    it('ACC-A1: sin código publicado, la app está abierta', async () => {
      expect(await status()).toEqual({ state: 'open' });
      expect(await ctx.access.published()).toBeNull();
    });

    it('publicado, hace falta cargarlo y se ve el comentario del profe', async () => {
      const before = Date.now();
      await publish('abc23d', ' Está en la pizarra ');
      expect(await status()).toEqual({ state: 'required', message: 'Está en la pizarra' });
      const published = await ctx.access.published();
      expect(published).toEqual({
        code: 'ABC23D',
        message: 'Está en la pizarra',
        version: expect.any(Number),
        publishedAt: expect.any(Number),
      });
      expect(published?.version).toBeGreaterThanOrEqual(before);
    });

    it('ACC-A4: vale en minúsculas y con espacios; otro código se rechaza', async () => {
      await publish('ABC23D');
      await expect(ctx.access.redeem(ctx.uid, 'zzzzzz')).rejects.toMatchObject({
        code: 'ACCESS_CODE',
        fields: { code: ['El código no es correcto. Pedile el actual a tu profe.'] },
      });
      expect(await status()).toMatchObject({ state: 'required' });
      await ctx.access.redeem(ctx.uid, ' abc 23d ');
      expect(await status()).toEqual({ state: 'granted' });
    });

    it('ACC-A7: uno nuevo vence al anterior, aunque sea el mismo texto', async () => {
      await publish('ABC23D');
      await ctx.access.redeem(ctx.uid, 'ABC23D');
      const first = await ctx.access.published();
      await publish('ABC23D');
      const second = await ctx.access.published();
      expect(second?.version).toBeGreaterThan(first?.version ?? 0);
      expect(await status()).toEqual({ state: 'required', message: null });
      await publish('XYZ789');
      await expect(ctx.access.redeem(ctx.uid, 'ABC23D')).rejects.toMatchObject({
        code: 'ACCESS_CODE',
      });
      await ctx.access.redeem(ctx.uid, 'XYZ789');
      expect(await status()).toEqual({ state: 'granted' });
    });

    it('cuenta cuántos cargaron el vigente', async () => {
      await publish('ABC23D');
      const version = (await ctx.access.published())?.version ?? 0;
      expect(await ctx.access.enabledCount(version)).toBe(0);
      await ctx.access.redeem(ctx.uid, 'ABC23D');
      expect(await ctx.access.enabledCount(version)).toBe(1);
      await publish('XYZ789');
      const next = (await ctx.access.published())?.version ?? 0;
      expect(await ctx.access.enabledCount(next)).toBe(0);
    });

    it('fuera de límites es VALIDATION por campo y no publica ni carga nada', async () => {
      await expect(publish('abc')).rejects.toMatchObject({
        code: 'VALIDATION',
        fields: { code: ['Entre 6 y 20 letras o números'] },
      });
      await expect(publish('ABC23D', 'a'.repeat(301))).rejects.toMatchObject({
        code: 'VALIDATION',
        fields: { message: ['Máximo 300 caracteres'] },
      });
      expect(await ctx.access.published()).toBeNull();
      await publish('ABC23D');
      await expect(ctx.access.redeem(ctx.uid, ' ')).rejects.toMatchObject({
        code: 'VALIDATION',
        fields: { code: ['Ingresá el código'] },
      });
    });

    it('ACC-A15: el alias se cambia al instante y no toca el resto del perfil', async () => {
      const before = await ctx.account.getProfile(ctx.uid);
      const { value, synced } = await ctx.account.updateAlias(ctx.uid, ' Otro alias ');
      expect(value).toBe('Otro alias');
      await synced;
      expect(await ctx.account.getProfile(ctx.uid)).toEqual({ ...before, alias: 'Otro alias' });
    });

    it('ACC-A15: un alias fuera de límites es VALIDATION y queda el anterior', async () => {
      await expect(ctx.account.updateAlias(ctx.uid, 'x')).rejects.toMatchObject({
        code: 'VALIDATION',
        fields: { alias: ['Entre 2 y 40 caracteres'] },
      });
      expect(await ctx.account.getProfile(ctx.uid)).toMatchObject({ alias: 'Atleta' });
    });
  });
}
