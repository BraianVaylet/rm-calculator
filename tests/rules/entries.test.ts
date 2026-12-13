import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import {
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { describe, it } from 'vitest';
import { LIMITS } from '../../src/domain/limits';
import {
  ACTORS,
  type Actor,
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

describe('consultas que cruzan usuarios (R2)', () => {
  it.each(ACTORS)('collection group de entries se niega · %s', async (actor) => {
    await assertFails(getDocs(collectionGroup(dbAs(actor), 'entries')));
  });

  it.each(ACTORS)('collection group de exercises se niega · %s', async (actor) => {
    await assertFails(getDocs(collectionGroup(dbAs(actor), 'exercises')));
  });
});
