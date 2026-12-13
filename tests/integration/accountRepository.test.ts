import { deleteApp } from 'firebase/app';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, serverTimestamp, writeBatch } from 'firebase/firestore';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createAccountRepository } from '../../src/data/firebase/accountRepository';
import { initFirebase } from '../../src/data/firebase/app';
import { DEMO_PROJECT_ID } from '../../src/data/firebase/config';
import { DEFAULT_EXERCISES, DEFAULT_RM_KG } from '../../src/domain/exercises';

// DATA-5 contra los emuladores, con las reglas reales. Se verifica leyendo
// Firestore directo: el contrato completo (con watchList) corre desde DATA-6.
const services = initFirebase(
  { mode: 'emulators', projectId: DEMO_PROJECT_ID },
  { cache: 'memory' },
);
const account = createAccountRepository(services);

const TODAY = '2026-06-10';
const PASSWORD = 'secreto-123';

async function newUser(): Promise<{ uid: string; email: string }> {
  await signOut(services.auth);
  const email = `atleta-${crypto.randomUUID()}@example.com`;
  const { user } = await createUserWithEmailAndPassword(services.auth, email, PASSWORD);
  return { uid: user.uid, email };
}

const exercisesOf = (uid: string) => getDocs(collection(services.db, 'users', uid, 'exercises'));
const entriesOf = (uid: string, exerciseId: string) =>
  getDocs(collection(services.db, 'users', uid, 'exercises', exerciseId, 'entries'));

let uid: string;
beforeEach(async () => {
  ({ uid } = await newUser());
});

afterAll(async () => {
  await deleteApp(services.app);
});

describe('AccountRepository sobre Firestore', () => {
  it('sin precarga no hay perfil', async () => {
    expect(await account.getProfile(uid)).toBeNull();
  });

  it('ensureSeeded crea perfil, 11 ejercicios y su primer registro (EJE-A1)', async () => {
    expect(await account.ensureSeeded(uid, 'Atleta', TODAY)).toBe('created');
    expect(await account.getProfile(uid)).toEqual({ alias: 'Atleta' });

    const user = await getDoc(doc(services.db, 'users', uid));
    expect(user.data()).toMatchObject({ alias: 'Atleta', schemaVersion: 2 });

    const exercises = await exercisesOf(uid);
    expect(exercises.docs.map((d) => d.data().name).sort()).toEqual([...DEFAULT_EXERCISES].sort());
    // Hasta DATA-11 la precarga sigue en la cuenta del atleta, como ejercicios propios (R4').
    expect(new Set(exercises.docs.map((d) => d.data().source))).toEqual(new Set(['own']));
    for (const exercise of exercises.docs) {
      expect(exercise.data()).toMatchObject({
        gimnastico: false,
        observacion: null,
        dolor: false,
        current: { rmKg: DEFAULT_RM_KG, reps: null, date: TODAY },
      });
      const entries = await entriesOf(uid, exercise.id);
      expect(entries.docs.map((d) => d.data())).toEqual([
        expect.objectContaining({ rmKg: DEFAULT_RM_KG, reps: null, date: TODAY, comment: null }),
      ]);
    }
  });

  it('dos llamadas en paralelo precargan una sola vez (EJE-A2)', async () => {
    const results = await Promise.all([
      account.ensureSeeded(uid, 'Atleta', TODAY),
      account.ensureSeeded(uid, 'Atleta', TODAY),
    ]);
    expect(results.sort()).toEqual(['created', 'existing']);
    expect(await account.ensureSeeded(uid, 'Otro', TODAY)).toBe('existing');
    expect(await account.getProfile(uid)).toEqual({ alias: 'Atleta' });
    expect((await exercisesOf(uid)).size).toBe(DEFAULT_EXERCISES.length);
  });

  it('un alias inválido es VALIDATION y no escribe nada', async () => {
    await expect(account.ensureSeeded(uid, 'x', TODAY)).rejects.toMatchObject({
      code: 'VALIDATION',
      fields: { alias: [expect.any(String)] },
    });
    expect(await account.getProfile(uid)).toBeNull();
  });

  it('deleteAllData borra todo en más de un lote (> 500 operaciones)', async () => {
    await account.ensureSeeded(uid, 'Atleta', TODAY);
    const [first] = (await exercisesOf(uid)).docs;
    if (!first) throw new Error('sin ejercicios');
    const entries = collection(services.db, 'users', uid, 'exercises', first.id, 'entries');
    for (let b = 0; b < 2; b++) {
      const batch = writeBatch(services.db);
      for (let i = 0; i < 260; i++) {
        batch.set(doc(entries), {
          rmKg: 50 + i / 4,
          reps: null,
          date: TODAY,
          comment: null,
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
    expect((await entriesOf(uid, first.id)).size).toBe(521);

    await account.deleteAllData(uid);

    expect(await account.getProfile(uid)).toBeNull();
    expect((await exercisesOf(uid)).size).toBe(0);
    expect((await entriesOf(uid, first.id)).size).toBe(0);
  });

  it('deleteAllData no toca los datos de otra persona', async () => {
    const other = await newUser();
    await account.ensureSeeded(other.uid, 'Otra', TODAY);

    ({ uid } = await newUser());
    await account.ensureSeeded(uid, 'Atleta', TODAY);
    await account.deleteAllData(uid);

    await signOut(services.auth);
    await signInWithEmailAndPassword(services.auth, other.email, PASSWORD);
    expect(await account.getProfile(other.uid)).toEqual({ alias: 'Otra' });
    expect((await exercisesOf(other.uid)).size).toBe(DEFAULT_EXERCISES.length);
  });

  it('leer el perfil de otra persona no filtra el error crudo de Firebase', async () => {
    await expect(account.getProfile('otro-usuario')).rejects.toMatchObject({
      name: 'AppError',
      code: 'ERROR',
    });
  });
});
