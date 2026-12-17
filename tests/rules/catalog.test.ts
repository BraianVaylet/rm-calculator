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
  ADMIN,
  CATALOG_ITEM_PATH,
  CATALOG_PATH,
  dbFor,
  OWNER,
  setupRulesEnv,
  USER_PATH,
  validCatalogItem,
} from './setup';

// R7 (009 tech §4): catalog/{id}. Lee toda cuenta con sesión; escribe solo el admin;
// nadie borra (borrado lógico con `deleted`).
setupRulesEnv();

const NEW_PATH = `${CATALOG_PATH}/front-sq`;
const check = (ok: boolean, p: Promise<unknown>) => (ok ? assertSucceeds(p) : assertFails(p));
const createAsAdmin = (data: Record<string, unknown>) => setDoc(doc(dbFor(ADMIN), NEW_PATH), data);
const updateAsAdmin = (data: Record<string, unknown>) =>
  updateDoc(doc(dbFor(ADMIN), CATALOG_ITEM_PATH), { ...data, updatedAt: serverTimestamp() });

describe('catalog: matriz admin / atleta / anónimo (CAT-A17)', () => {
  const actors: [string, string | null, boolean][] = [
    ['admin', ADMIN, true],
    ['atleta', OWNER, false],
    ['anónimo', null, false],
  ];

  it.each(actors)('get y list · %s', async (_, uid) => {
    await check(uid !== null, getDoc(doc(dbFor(uid), CATALOG_ITEM_PATH)));
    await check(uid !== null, getDocs(collection(dbFor(uid), CATALOG_PATH)));
  });

  it.each(actors)('create · %s', async (_, uid, ok) => {
    await check(ok, setDoc(doc(dbFor(uid), NEW_PATH), validCatalogItem()));
  });

  it.each(actors)('update · %s', async (_, uid, ok) => {
    await check(
      ok,
      updateDoc(doc(dbFor(uid), CATALOG_ITEM_PATH), {
        name: 'Back Squat',
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it.each(actors)('delete se niega siempre · %s', async (_, uid) => {
    await assertFails(deleteDoc(doc(dbFor(uid), CATALOG_ITEM_PATH)));
  });

  it('el admin borra con deleted: true', async () => {
    await assertSucceeds(updateAsAdmin({ deleted: true }));
  });

  // Desde MEJ-A11 el admin lista (solo lee) los datos de los atletas: ver adminRead.test.ts.
  it('el admin no lee el perfil de un atleta documento por documento', async () => {
    await assertFails(getDoc(doc(dbFor(ADMIN), USER_PATH)));
  });
});

describe('catalog: forma (CAT-A18)', () => {
  it.each([
    [LIMITS.exerciseName.max, true],
    [LIMITS.exerciseName.max + 1, false],
    [0, false],
  ])('nombre de %s caracteres → %s', async (length, ok) => {
    await check(ok, createAsAdmin({ ...validCatalogItem(), name: 'a'.repeat(length) }));
  });

  it('nombre de solo espacios se rechaza', async () => {
    await assertFails(createAsAdmin({ ...validCatalogItem(), name: '   ' }));
  });

  it.each([
    [LIMITS.observacion.max, true],
    [LIMITS.observacion.max + 1, false],
  ])('observación de %s caracteres → %s', async (length, ok) => {
    await check(ok, createAsAdmin({ ...validCatalogItem(), observacion: 'a'.repeat(length) }));
  });

  it('campos extra o faltantes se rechazan', async () => {
    await assertFails(createAsAdmin({ ...validCatalogItem(), dolor: false }));
    const { deleted: _, ...missing } = validCatalogItem();
    await assertFails(createAsAdmin(missing));
  });

  it('tipos: gimnastico y deleted booleanos', async () => {
    await assertFails(createAsAdmin({ ...validCatalogItem(), deleted: 'si' }));
    await assertFails(createAsAdmin({ ...validCatalogItem(), gimnastico: 1 }));
  });

  it('el alta nace sin borrar y con la hora del servidor', async () => {
    await assertFails(createAsAdmin({ ...validCatalogItem(), deleted: true }));
    await assertFails(createAsAdmin({ ...validCatalogItem(), createdAt: Timestamp.fromMillis(0) }));
    await assertFails(createAsAdmin({ ...validCatalogItem(), updatedAt: Timestamp.fromMillis(0) }));
  });

  it('al modificar: createdAt inmutable, updatedAt del servidor, límites', async () => {
    await assertFails(updateAsAdmin({ createdAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(dbFor(ADMIN), CATALOG_ITEM_PATH), { name: 'Back Squat' }));
    await assertFails(updateAsAdmin({ name: 'a'.repeat(LIMITS.exerciseName.max + 1) }));
    await assertFails(updateAsAdmin({ extra: 1 }));
    await assertSucceeds(updateAsAdmin({ gimnastico: true, observacion: 'Barra alta' }));
  });
});
