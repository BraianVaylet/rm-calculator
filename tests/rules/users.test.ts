import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { describe, it } from 'vitest';
import { LIMITS } from '../../src/domain/limits';
import { ACTORS, type Actor, asAdmin, dbAs, setupRulesEnv, USER_PATH, validUser } from './setup';

// R2 y R3 (000 tech §6): users/{uid}.
setupRulesEnv();

const expectFor = (actor: Actor, ok: Actor[]) =>
  ok.includes(actor) ? assertSucceeds : assertFails;

async function withoutProfile() {
  await asAdmin((db) => deleteDoc(doc(db, USER_PATH)));
}

describe('users/{uid}: matriz de actores', () => {
  it.each(ACTORS)('get · %s', async (actor) => {
    await expectFor(actor, ['dueño'])(getDoc(doc(dbAs(actor), USER_PATH)));
  });

  it.each(ACTORS)('list de users se niega siempre · %s', async (actor) => {
    await assertFails(getDocs(collection(dbAs(actor), 'users')));
  });

  it.each(ACTORS)('create · %s', async (actor) => {
    await withoutProfile();
    await expectFor(actor, ['dueño'])(setDoc(doc(dbAs(actor), USER_PATH), validUser()));
  });

  it.each(ACTORS)(
    'update se niega siempre (editar perfil fuera de alcance) · %s',
    async (actor) => {
      await assertFails(updateDoc(doc(dbAs(actor), USER_PATH), { alias: 'Otro alias' }));
    },
  );

  it.each(ACTORS)('delete · %s', async (actor) => {
    await expectFor(actor, ['dueño'])(deleteDoc(doc(dbAs(actor), USER_PATH)));
  });
});

describe('users/{uid}: forma del alta', () => {
  const create = async (data: Record<string, unknown>) => {
    await withoutProfile();
    return setDoc(doc(dbAs('dueño'), USER_PATH), data);
  };

  it('campos extra o faltantes se rechazan', async () => {
    await assertFails(create({ ...validUser(), extra: true }));
    const { schemaVersion: _, ...missing } = validUser();
    await assertFails(create(missing));
  });

  it('createdAt tiene que ser la hora del servidor', async () => {
    await assertFails(create({ ...validUser(), createdAt: Timestamp.fromMillis(0) }));
  });

  it("schemaVersion tiene que ser 2 (R3', v2)", async () => {
    await assertFails(create({ ...validUser(), schemaVersion: 1 }));
    await assertFails(create({ ...validUser(), schemaVersion: 3 }));
  });

  it.each([
    [LIMITS.alias.min, true],
    [LIMITS.alias.min - 1, false],
    [LIMITS.alias.max, true],
    [LIMITS.alias.max + 1, false],
  ])('alias de %s caracteres → %s', async (length, ok) => {
    const result = create({ ...validUser(), alias: 'a'.repeat(length) });
    await (ok ? assertSucceeds(result) : assertFails(result));
  });

  it('alias con letras acentuadas, números, punto, guion y guion bajo pasa', async () => {
    await assertSucceeds(create({ ...validUser(), alias: 'Ñandú_2.0-x' }));
  });

  it('alias con caracteres fuera del patrón o que no es texto se rechaza', async () => {
    await assertFails(create({ ...validUser(), alias: '<script>' }));
    await assertFails(create({ ...validUser(), alias: 42 }));
  });
});
