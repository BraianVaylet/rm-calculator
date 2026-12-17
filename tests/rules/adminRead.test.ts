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
  updateDoc,
} from 'firebase/firestore';
import { describe, it } from 'vitest';
import {
  ADMIN,
  dbFor,
  ENTRIES_PATH,
  ENTRY_PATH,
  EXERCISE_PATH,
  EXERCISES_PATH,
  OTHER,
  OWNER,
  setupRulesEnv,
  USER_PATH,
  validEntry,
  validOwnExercise,
} from './setup';

// MEJ-A11 (spec 012): el profe lee, solo con consultas, los perfiles, ejercicios y
// registros de todos los atletas para las estadísticas. Escribir sigue negado, y un
// atleta sigue sin ver nada ajeno (R2).
setupRulesEnv();

describe('lectura del admin para estadísticas de atletas (MEJ-A11)', () => {
  it('MEJ-A11: el admin lista los perfiles de los atletas', async () => {
    await assertSucceeds(getDocs(collection(dbFor(ADMIN), 'users')));
  });

  it('MEJ-A11: el admin consulta todos los ejercicios y registros (collection group)', async () => {
    await assertSucceeds(getDocs(collectionGroup(dbFor(ADMIN), 'exercises')));
    await assertSucceeds(getDocs(collectionGroup(dbFor(ADMIN), 'entries')));
  });

  it('MEJ-A11: el admin lista los ejercicios y registros de un atleta', async () => {
    await assertSucceeds(getDocs(collection(dbFor(ADMIN), EXERCISES_PATH)));
    await assertSucceeds(getDocs(collection(dbFor(ADMIN), ENTRIES_PATH)));
  });

  it('MEJ-A11: el admin no escribe nada de un atleta', async () => {
    const db = dbFor(ADMIN);
    await assertFails(setDoc(doc(db, `${EXERCISES_PATH}/nuevo`), validOwnExercise()));
    await assertFails(
      updateDoc(doc(db, EXERCISE_PATH), { name: 'Otro', updatedAt: serverTimestamp() }),
    );
    await assertFails(setDoc(doc(db, `${ENTRIES_PATH}/nuevo`), validEntry()));
    await assertFails(deleteDoc(doc(db, ENTRY_PATH)));
    await assertFails(deleteDoc(doc(db, EXERCISE_PATH)));
    await assertFails(deleteDoc(doc(db, USER_PATH)));
  });

  it('MEJ-A11: un atleta no lista perfiles ni consulta datos de otros', async () => {
    for (const uid of [OWNER, OTHER]) {
      const db = dbFor(uid);
      await assertFails(getDocs(collection(db, 'users')));
      await assertFails(getDocs(collectionGroup(db, 'exercises')));
      await assertFails(getDocs(collectionGroup(db, 'entries')));
    }
    await assertFails(getDocs(collection(dbFor(OTHER), EXERCISES_PATH)));
    await assertFails(getDoc(doc(dbFor(OTHER), USER_PATH)));
  });

  it('MEJ-A11: sin sesión no se lista nada', async () => {
    await assertFails(getDocs(collection(dbFor(null), 'users')));
    await assertFails(getDocs(collectionGroup(dbFor(null), 'entries')));
  });
});
