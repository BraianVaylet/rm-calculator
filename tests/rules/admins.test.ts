import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc, updateDoc } from 'firebase/firestore';
import { describe, it } from 'vitest';
import { ADMIN, ADMIN_DOC_PATH, dbFor, OWNER, setupRulesEnv } from './setup';

// R6 (009 tech §4): admins/{uid}. La marca de admin la crea el autor a mano en la
// consola; desde el cliente solo se pregunta por la propia.
setupRulesEnv();

describe('admins: CAT-A17', () => {
  it('cada cuenta lee solo su propio documento', async () => {
    await assertSucceeds(getDoc(doc(dbFor(ADMIN), ADMIN_DOC_PATH)));
    // Un atleta pregunta por sí mismo: permitido, aunque no exista.
    await assertSucceeds(getDoc(doc(dbFor(OWNER), `admins/${OWNER}`)));
    await assertFails(getDoc(doc(dbFor(OWNER), ADMIN_DOC_PATH)));
    await assertFails(getDoc(doc(dbFor(null), ADMIN_DOC_PATH)));
  });

  it.each([ADMIN, OWNER, null])('nadie lista admins · %s', async (uid) => {
    await assertFails(getDocs(collection(dbFor(uid), 'admins')));
  });

  it('un atleta no puede crearse admin', async () => {
    await assertFails(setDoc(doc(dbFor(OWNER), `admins/${OWNER}`), {}));
  });

  it('ni el admin escribe ni borra su marca', async () => {
    await assertFails(setDoc(doc(dbFor(ADMIN), `admins/${OWNER}`), {}));
    await assertFails(updateDoc(doc(dbFor(ADMIN), ADMIN_DOC_PATH), { x: 1 }));
    await assertFails(deleteDoc(doc(dbFor(ADMIN), ADMIN_DOC_PATH)));
  });
});
