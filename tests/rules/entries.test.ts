import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import {
  arrayRemove,
  arrayUnion,
  collection,
  collectionGroup,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { describe, expect, it } from 'vitest';
import { LIMITS } from '../../src/domain/limits';
import {
  ACTORS,
  type Actor,
  asAdmin,
  dbAs,
  ENTRIES_PATH,
  ENTRY_PATH,
  setupRulesEnv,
  validEntry,
} from './setup';

// R2 y R5 (000 tech §6, 004 tech §3): .../exercises/{exerciseId}/entries/{entryId}.
setupRulesEnv();

const expectFor = (actor: Actor, ok: Actor[]) =>
  ok.includes(actor) ? assertSucceeds : assertFails;
const NEW_PATH = `${ENTRIES_PATH}/en2`;

const create = (data: Record<string, unknown>) => setDoc(doc(dbAs('dueño'), NEW_PATH), data);
const check = (ok: boolean, p: Promise<unknown>) => (ok ? assertSucceeds(p) : assertFails(p));

describe('entries: matriz de actores', () => {
  it.each(ACTORS)('get · %s', async (actor) => {
    await expectFor(actor, ['dueño'])(getDoc(doc(dbAs(actor), ENTRY_PATH)));
  });

  it.each(ACTORS)('list · %s', async (actor) => {
    await expectFor(actor, ['dueño'])(getDocs(collection(dbAs(actor), ENTRIES_PATH)));
  });

  it.each(ACTORS)('create · %s', async (actor) => {
    await expectFor(actor, ['dueño'])(setDoc(doc(dbAs(actor), NEW_PATH), validEntry()));
  });

  it.each(ACTORS)('update · %s', async (actor) => {
    await expectFor(actor, ['dueño'])(updateDoc(doc(dbAs(actor), ENTRY_PATH), { rmKg: 105 }));
  });

  it.each(ACTORS)('delete · %s', async (actor) => {
    await expectFor(actor, ['dueño'])(deleteDoc(doc(dbAs(actor), ENTRY_PATH)));
  });
});

// REG-A16 (R4): los límites se aplican aunque se salteen las pantallas.
describe('entries: forma del alta', () => {
  it('campos extra o faltantes se rechazan', async () => {
    await assertFails(create({ ...validEntry(), extra: 1 }));
    const { comment: _, ...missing } = validEntry();
    await assertFails(create(missing));
  });

  it('rmKg y reps los dos en null es válido: el modo lo valida el dominio', async () => {
    await assertSucceeds(create({ ...validEntry(), rmKg: null, reps: null }));
  });

  it.each([
    [{ rmKg: LIMITS.rmKg.max }, true],
    [{ rmKg: LIMITS.rmKg.max + 0.01 }, false],
    [{ rmKg: 0 }, false],
    [{ rmKg: -5 }, false],
    [{ rmKg: '100' }, false],
    [{ rmKg: null, reps: LIMITS.reps.min }, true],
    [{ rmKg: null, reps: LIMITS.reps.max }, true],
    [{ rmKg: null, reps: LIMITS.reps.max + 1 }, false],
    [{ rmKg: null, reps: 0 }, false],
    [{ rmKg: null, reps: 2.5 }, false],
  ])('%o → %s', async (fields, ok) => {
    await check(ok, create({ ...validEntry(), ...fields }));
  });

  it.each([
    [LIMITS.comment.max, true],
    [LIMITS.comment.max + 1, false],
  ])('comentario de %s caracteres → %s', async (length, ok) => {
    await check(ok, create({ ...validEntry(), comment: 'c'.repeat(length) }));
  });

  it('el comentario es texto o null', async () => {
    await assertFails(create({ ...validEntry(), comment: 3 }));
  });

  it.each([
    ['2026-06-10', true],
    ['2024-02-29', true],
    ['2000-02-29', true],
    ['2026-12-31', true],
    ['2026-01-31', true],
    ['2023-02-29', false],
    ['1900-02-29', false],
    ['2026-02-30', false],
    ['2026-04-31', false],
    ['2026-13-01', false],
    ['2026-00-10', false],
    ['2026-01-00', false],
    ['2026-1-10', false],
    ['26-01-10', false],
    ['2026-06-10T00:00', false],
  ])('fecha %s → %s', async (date, ok) => {
    await check(ok, create({ ...validEntry(), date }));
  });

  it('la fecha tiene que ser texto', async () => {
    await assertFails(create({ ...validEntry(), date: Timestamp.now() }));
  });

  it('createdAt tiene que ser la hora del servidor', async () => {
    await assertFails(create({ ...validEntry(), createdAt: Timestamp.fromMillis(0) }));
  });
});

describe('entries: modificación', () => {
  const update = (data: Record<string, unknown>) => updateDoc(doc(dbAs('dueño'), ENTRY_PATH), data);

  it('se editan valor, fecha y comentario conservando createdAt', async () => {
    await assertSucceeds(update({ rmKg: 110, date: '2026-07-01', comment: 'movido' }));
  });

  it('createdAt es inmutable', async () => {
    await assertFails(update({ createdAt: serverTimestamp() }));
  });

  it('los límites valen también al modificar', async () => {
    await assertFails(update({ rmKg: LIMITS.rmKg.max + 1 }));
    await assertFails(update({ date: '2026-02-30' }));
    await assertFails(update({ extra: true }));
  });
});

// Series de un RM (018 tech §2): se agregan y se sacan de a una, nunca junto con el registro.
describe('entries: series (SER-A15)', () => {
  const serieId = (n: number) => `serie${String(n).padStart(15, '0')}`;
  const serie = (n = 1, fields: Record<string, unknown> = {}) => ({
    id: serieId(n),
    reps: 5,
    kg: 80,
    date: '2026-06-12',
    ...fields,
  });
  const many = (count: number) => Array.from({ length: count }, (_, i) => serie(i + 1));
  const update = (data: Record<string, unknown>, actor: Actor = 'dueño') =>
    updateDoc(doc(dbAs(actor), ENTRY_PATH), data);
  const add = (value: unknown) => update({ series: arrayUnion(value) });
  /** El RM ya tiene estas series, sin pasar por las reglas. */
  const given = (series: unknown[]) => asAdmin((db) => updateDoc(doc(db, ENTRY_PATH), { series }));

  it.each(ACTORS)('agregar la primera, sin el campo todavía · %s', async (actor) => {
    await expectFor(actor, ['dueño'])(update({ series: arrayUnion(serie()) }, actor));
  });

  it.each(ACTORS)('sacar una · %s', async (actor) => {
    await given(many(2));
    await expectFor(actor, ['dueño'])(update({ series: arrayRemove(serie(1)) }, actor));
  });

  it('dos con los mismos números son dos series', async () => {
    await assertSucceeds(add(serie(1)));
    await assertSucceeds(add(serie(2)));
  });

  it('sacar la única deja la lista vacía', async () => {
    await given(many(1));
    await assertSucceeds(update({ series: arrayRemove(serie(1)) }));
  });

  it.each([
    [LIMITS.series.perRm - 1, true],
    [LIMITS.series.perRm, false],
  ])('agregar una cuando ya hay %s → %s', async (count, ok) => {
    await given(many(count));
    await check(ok, add(serie(count + 1)));
  });

  it.each([
    [{ kg: LIMITS.rmKg.max }, true],
    [{ kg: LIMITS.rmKg.max + 0.01 }, false],
    [{ kg: 0 }, false],
    [{ kg: null }, false],
    [{ kg: '80' }, false],
    [{ reps: LIMITS.reps.min }, true],
    [{ reps: LIMITS.reps.max }, true],
    [{ reps: LIMITS.reps.max + 1 }, false],
    [{ reps: 0 }, false],
    [{ reps: 2.5 }, false],
    [{ reps: null }, false],
    [{ date: '2026-02-30' }, false],
    [{ date: null }, false],
    [{ id: 'corto' }, false],
    [{ id: 'con-guion-000000000' + '1' }, false],
    [{ id: 7 }, false],
    [{ extra: 1 }, false],
  ])('serie con %o → %s', async (fields, ok) => {
    await check(ok, add(serie(1, fields)));
  });

  it('una serie incompleta, o que no es una serie, se rechaza', async () => {
    const { date: _, ...missing } = serie();
    await assertFails(add(missing));
    await assertFails(add('5 × 80'));
    await assertFails(update({ series: 'x' }));
    await assertFails(update({ series: null }));
    await assertFails(update({ series: { 0: serie() } }));
  });

  it('dos a la vez se rechazan', async () => {
    await assertFails(update({ series: arrayUnion(serie(1), serie(2)) }));
    await given(many(3));
    await assertFails(update({ series: arrayRemove(serie(1), serie(2)) }));
    await assertFails(update({ series: [] }));
    await assertFails(update({ series: deleteField() }));
  });

  it('una guardada no se modifica ni se reemplaza', async () => {
    await given(many(2));
    await assertFails(update({ series: [serie(1, { kg: 90 }), serie(2)] }));
    await assertFails(update({ series: [serie(1), serie(3)] }));
    await assertFails(update({ series: [serie(3)] }));
    // Repetir una para que la cuenta dé, mientras se pierde otra.
    await assertFails(update({ series: [serie(1), serie(1), serie(3)] }));
  });

  it('no se escriben junto con el registro ni en el alta', async () => {
    await assertFails(update({ rmKg: 105, series: arrayUnion(serie()) }));
    await assertFails(create({ ...validEntry(), series: [] }));
    await assertFails(create({ ...validEntry(), series: [serie()] }));
  });
});

// SER-A14: también vale para una versión anterior de la app, que no conoce el campo.
describe('entries: editar un RM con series', () => {
  it('cambian el valor, la fecha y el comentario, y las series quedan', async () => {
    const series = [{ id: 'serie000000000000001', reps: 5, kg: 80, date: '2026-06-12' }];
    await asAdmin((db) => updateDoc(doc(db, ENTRY_PATH), { series }));
    const ref = doc(dbAs('dueño'), ENTRY_PATH);

    await assertSucceeds(updateDoc(ref, { rmKg: 110, date: '2026-07-01', comment: 'movido' }));

    expect((await getDoc(ref)).data()).toMatchObject({ rmKg: 110, series });
  });
});

describe('consultas que cruzan usuarios (R2)', () => {
  it.each(ACTORS)('collection group de entries se niega · %s', async (actor) => {
    await assertFails(getDocs(collectionGroup(dbAs(actor), 'entries')));
  });

  it.each(ACTORS)('collection group de exercises se niega · %s', async (actor) => {
    await assertFails(getDocs(collectionGroup(dbAs(actor), 'exercises')));
  });
});
