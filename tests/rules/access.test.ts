import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  type Firestore,
  getDoc,
  getDocs,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { describe, it } from 'vitest';
import { LIMITS } from '../../src/domain/limits';
import {
  ACCESS_PATH,
  ADMIN,
  CATALOG_ITEM_PATH,
  CATALOG_PATH,
  dbFor,
  ENTRIES_PATH,
  EXERCISE_PATH,
  EXERCISES_PATH,
  OTHER,
  OWNER,
  redeemFields,
  SECRET_PATH,
  setupRulesEnv,
  USER_PATH,
  validAccess,
  validCatalogLink,
  validEntry,
  withCode,
} from './setup';

// R7, R8 y R9 (016 tech §2): el código de acceso y lo que habilita. Cargarlo es R3, en
// users.test.ts.
setupRulesEnv();

const check = (ok: boolean, p: Promise<unknown>) => (ok ? assertSucceeds(p) : assertFails(p));

type Published = { access?: Record<string, unknown>; secret?: Record<string, unknown> };

/** Los dos documentos en un lote, como los escribe la app. */
function publish(
  db: Firestore,
  version: number,
  { access = {}, secret = {} }: Published = {},
): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(db, ACCESS_PATH), { ...validAccess(version), ...access });
  batch.set(doc(db, SECRET_PATH), { code: 'ABC23D', version, ...secret });
  return batch.commit();
}

const actors: [string, string | null][] = [
  ['admin', ADMIN],
  ['atleta', OWNER],
  ['anónimo', null],
];

describe('access y accessSecret: quién lee y quién publica (ACC-A8)', () => {
  it.each(actors)('ACC-A8: el aviso de que hay código lo lee toda cuenta · %s', async (_, uid) => {
    await withCode('ABC23D');
    await check(uid !== null, getDoc(doc(dbFor(uid), ACCESS_PATH)));
  });

  it.each(actors)('ACC-A8: el código lo lee solo el admin · %s', async (_, uid) => {
    await withCode('ABC23D');
    await check(uid === ADMIN, getDoc(doc(dbFor(uid), SECRET_PATH)));
  });

  it('ACC-A8: quien lo cargó tampoco lo lee', async () => {
    await withCode('ABC23D');
    const db = dbFor(OWNER);
    await assertSucceeds(updateDoc(doc(db, USER_PATH), redeemFields('ABC23D')));
    await assertFails(getDoc(doc(db, SECRET_PATH)));
  });

  it.each(actors)('publicar y renovar · %s', async (_, uid) => {
    await check(uid === ADMIN, publish(dbFor(uid), 1));
    await withCode('ABC23D', 1);
    await check(uid === ADMIN, publish(dbFor(uid), 2));
  });

  it.each(actors)('no se listan ni se borran · %s', async (_, uid) => {
    await withCode('ABC23D');
    const db = dbFor(uid);
    await assertFails(getDocs(collection(db, 'access')));
    await assertFails(getDocs(collection(db, 'accessSecret')));
    await assertFails(deleteDoc(doc(db, ACCESS_PATH)));
    await assertFails(deleteDoc(doc(db, SECRET_PATH)));
  });

  it('solo existe el documento current', async () => {
    const db = dbFor(ADMIN);
    await assertFails(setDoc(doc(db, 'access/otro'), validAccess()));
    await assertFails(setDoc(doc(db, 'accessSecret/otro'), { code: 'ABC23D', version: 1 }));
  });
});

describe('publicar: los dos documentos van juntos y con versión nueva (ACC-A7)', () => {
  it('ACC-A7: uno sin el otro se rechaza', async () => {
    const db = dbFor(ADMIN);
    await assertFails(setDoc(doc(db, ACCESS_PATH), validAccess(1)));
    await assertFails(setDoc(doc(db, SECRET_PATH), { code: 'ABC23D', version: 1 }));
    await withCode('ABC23D', 1);
    await assertFails(setDoc(doc(db, ACCESS_PATH), validAccess(2)));
    await assertFails(setDoc(doc(db, SECRET_PATH), { code: 'XYZ789', version: 2 }));
  });

  it('con versiones distintas se rechaza', async () => {
    await assertFails(publish(dbFor(ADMIN), 1, { secret: { version: 2 } }));
  });

  it('la versión siempre sube', async () => {
    await assertFails(publish(dbFor(ADMIN), 0));
    await withCode('ABC23D', 5);
    await assertFails(publish(dbFor(ADMIN), 5));
    await assertFails(publish(dbFor(ADMIN), 4));
    await assertSucceeds(publish(dbFor(ADMIN), 6));
  });

  it('la hora es la del servidor', async () => {
    await assertFails(
      publish(dbFor(ADMIN), 1, { access: { publishedAt: Timestamp.fromMillis(0) } }),
    );
  });

  it.each([
    ['campo extra en lo público', { access: { code: 'ABC23D' } }],
    ['campo extra en el secreto', { secret: { extra: true } }],
    ['versión que no es entera', { access: { version: 1.5 }, secret: { version: 1.5 } }],
    ['código en minúsculas', { secret: { code: 'abc23d' } }],
    ['código con otros caracteres', { secret: { code: 'ABC-23' } }],
    ['código que no es texto', { secret: { code: 123456 } }],
    ['comentario que no es texto', { access: { message: 42 } }],
  ])('se rechaza: %s', async (_, data) => {
    await assertFails(publish(dbFor(ADMIN), 1, data));
  });

  it.each([
    [LIMITS.accessCode.min, true],
    [LIMITS.accessCode.min - 1, false],
    [LIMITS.accessCode.max, true],
    [LIMITS.accessCode.max + 1, false],
  ])('ACC-A11: código de %s caracteres → %s', async (length, ok) => {
    await check(ok, publish(dbFor(ADMIN), 1, { secret: { code: 'A'.repeat(length) } }));
  });

  it.each([
    [LIMITS.accessMessage.max, true],
    [LIMITS.accessMessage.max + 1, false],
  ])('ACC-A11: comentario de %s caracteres → %s', async (length, ok) => {
    await check(ok, publish(dbFor(ADMIN), 1, { access: { message: 'a'.repeat(length) } }));
  });
});

describe('qué habilita el código (ACC-A1, A7, A8)', () => {
  const readCatalog = async (uid: string | null, ok: boolean) => {
    await check(ok, getDoc(doc(dbFor(uid), CATALOG_ITEM_PATH)));
    await check(ok, getDocs(collection(dbFor(uid), CATALOG_PATH)));
  };

  it('ACC-A1: sin código publicado, el catálogo lo lee toda cuenta', async () => {
    await readCatalog(OWNER, true);
    await readCatalog(OTHER, true);
    await readCatalog(null, false);
  });

  it('ACC-A8: con código, solo quien lo cargó y el admin', async () => {
    await withCode('ABC23D');
    await readCatalog(OWNER, false);
    await readCatalog(ADMIN, true);
    await readCatalog(null, false);
    await assertSucceeds(updateDoc(doc(dbFor(OWNER), USER_PATH), redeemFields('ABC23D')));
    await readCatalog(OWNER, true);
  });

  it('ACC-A8: una cuenta todavía sin perfil no lee el catálogo', async () => {
    await withCode('ABC23D');
    await readCatalog(OTHER, false);
  });

  it('ACC-A7: un código nuevo deja afuera a todos sin tocar sus perfiles', async () => {
    await withCode('ABC23D', 1);
    await assertSucceeds(updateDoc(doc(dbFor(OWNER), USER_PATH), redeemFields('ABC23D', 1)));
    await withCode('XYZ789', 2);
    await readCatalog(OWNER, false);
  });

  it('ACC-A7: las marcas propias se leen y se guardan sin el código', async () => {
    await withCode('ABC23D');
    const db = dbFor(OWNER);
    await assertSucceeds(getDocs(collection(db, EXERCISES_PATH)));
    await assertSucceeds(getDocs(collection(db, ENTRIES_PATH)));
    await assertSucceeds(setDoc(doc(db, ENTRIES_PATH, 'en2'), validEntry()));
    await assertSucceeds(deleteDoc(doc(db, ENTRIES_PATH, 'en2')));
    // El primer registro de un ejercicio del catálogo crea también el vínculo.
    await assertSucceeds(setDoc(doc(db, EXERCISES_PATH, 'back-sq'), validCatalogLink()));
    await assertSucceeds(getDoc(doc(db, EXERCISE_PATH)));
  });
});
