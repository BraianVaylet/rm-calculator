import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import {
  collection,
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
  ADMIN,
  asAdmin,
  dbAs,
  dbFor,
  redeemFields,
  setupRulesEnv,
  USER_PATH,
  validUser,
  withCode,
} from './setup';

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

  it.each(ACTORS)('ACC-A15: update del alias · %s', async (actor) => {
    await expectFor(actor, ['dueño'])(
      updateDoc(doc(dbAs(actor), USER_PATH), { alias: 'Otro alias' }),
    );
  });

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

describe('users/{uid}: modificar el alias (ACC-A15)', () => {
  const update = (data: Record<string, unknown>) => updateDoc(doc(dbAs('dueño'), USER_PATH), data);

  it.each([
    [LIMITS.alias.min, true],
    [LIMITS.alias.min - 1, false],
    [LIMITS.alias.max, true],
    [LIMITS.alias.max + 1, false],
  ])('ACC-A15: alias de %s caracteres → %s', async (length, ok) => {
    const result = update({ alias: 'a'.repeat(length) });
    await (ok ? assertSucceeds(result) : assertFails(result));
  });

  it('ACC-A15: fuera del patrón o que no es texto se rechaza', async () => {
    await assertFails(update({ alias: '<script>' }));
    await assertFails(update({ alias: 42 }));
  });

  it('ningún otro campo se modifica, ni solo ni junto con el alias', async () => {
    await assertFails(update({ createdAt: serverTimestamp() }));
    await assertFails(update({ schemaVersion: 3 }));
    await assertFails(update({ isAdmin: true }));
    await assertFails(update({ alias: 'Otro alias', isAdmin: true }));
  });

  it('el admin no modifica el perfil de un atleta', async () => {
    await assertFails(updateDoc(doc(dbFor(ADMIN), USER_PATH), { alias: 'Otro alias' }));
  });
});

describe('users/{uid}: cargar el código de acceso (ACC-A4, A5, A7)', () => {
  const update = (data: Record<string, unknown>) => updateDoc(doc(dbAs('dueño'), USER_PATH), data);

  it.each(ACTORS)('ACC-A5: carga el vigente en su perfil · %s', async (actor) => {
    await withCode('ABC23D');
    await expectFor(actor, ['dueño'])(
      updateDoc(doc(dbAs(actor), USER_PATH), redeemFields('ABC23D')),
    );
  });

  it('ACC-A4: uno que no es el vigente se rechaza', async () => {
    await withCode('ABC23D');
    await assertFails(update(redeemFields('ZZZZZZ')));
    await assertFails(update(redeemFields('abc23d')));
  });

  it('ACC-A7: el anterior deja de servir, con la versión vieja o con la nueva', async () => {
    await withCode('ABC23D', 1);
    await assertSucceeds(update(redeemFields('ABC23D', 1)));
    await withCode('XYZ789', 2);
    await assertFails(update(redeemFields('ABC23D', 1)));
    await assertFails(update(redeemFields('ABC23D', 2)));
    await assertSucceeds(update(redeemFields('XYZ789', 2)));
  });

  it('ACC-A8: la versión sola, sin el código, no habilita', async () => {
    await withCode('ABC23D');
    await assertFails(update({ accessVersion: 1 }));
    await assertFails(update({ accessVersion: 1, accessAt: serverTimestamp() }));
  });

  it('ACC-A8: con un código viejo cargado, no alcanza con subir la versión', async () => {
    await withCode('ABC23D', 1);
    await assertSucceeds(update(redeemFields('ABC23D', 1)));
    await withCode('XYZ789', 2);
    await assertFails(update({ accessVersion: 2, accessAt: serverTimestamp() }));
  });

  it('la hora es la del servidor', async () => {
    await withCode('ABC23D');
    await assertFails(update({ ...redeemFields('ABC23D'), accessAt: Timestamp.fromMillis(0) }));
  });

  it('no se combina con otro cambio', async () => {
    await withCode('ABC23D');
    await assertFails(update({ ...redeemFields('ABC23D'), alias: 'Otro alias' }));
    await assertFails(update({ ...redeemFields('ABC23D'), isAdmin: true }));
  });

  it('sin código publicado no hay nada que cargar', async () => {
    await assertFails(update(redeemFields('ABC23D')));
  });

  it('una cuenta nueva no se da de alta ya habilitada', async () => {
    await withCode('ABC23D');
    await withoutProfile();
    await assertFails(
      setDoc(doc(dbAs('dueño'), USER_PATH), { ...validUser(), ...redeemFields('ABC23D') }),
    );
  });

  it('con el código cargado se puede cambiar el alias', async () => {
    await withCode('ABC23D');
    await assertSucceeds(update(redeemFields('ABC23D')));
    await assertSucceeds(update({ alias: 'Otro alias' }));
  });
});
