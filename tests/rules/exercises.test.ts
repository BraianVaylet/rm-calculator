import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import {
  collection,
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
import { describe, it } from 'vitest';
import { LIMITS } from '../../src/domain/limits';
import {
  ACTORS,
  type Actor,
  dbAs,
  EXERCISE_PATH,
  EXERCISES_PATH,
  setupRulesEnv,
  validExercise,
} from './setup';

// R2 y R4 (000 tech §6): users/{uid}/exercises/{exerciseId}.
setupRulesEnv();

const expectFor = (actor: Actor, ok: Actor[]) =>
  ok.includes(actor) ? assertSucceeds : assertFails;
const NEW_PATH = `${EXERCISES_PATH}/ex2`;

const create = (data: Record<string, unknown>) => setDoc(doc(dbAs('dueño'), NEW_PATH), data);
const check = (ok: boolean, p: Promise<unknown>) => (ok ? assertSucceeds(p) : assertFails(p));

describe('exercises: matriz de actores', () => {
  it.each(ACTORS)('get · %s', async (actor) => {
    await expectFor(actor, ['dueño'])(getDoc(doc(dbAs(actor), EXERCISE_PATH)));
  });

  it.each(ACTORS)('list · %s', async (actor) => {
    await expectFor(actor, ['dueño'])(getDocs(collection(dbAs(actor), EXERCISES_PATH)));
  });

  it.each(ACTORS)('create · %s', async (actor) => {
    await expectFor(actor, ['dueño'])(setDoc(doc(dbAs(actor), NEW_PATH), validExercise()));
  });

  it.each(ACTORS)('update · %s', async (actor) => {
    await expectFor(actor, ['dueño'])(
      updateDoc(doc(dbAs(actor), EXERCISE_PATH), { name: 'Snatch', updatedAt: serverTimestamp() }),
    );
  });

  it.each(ACTORS)('delete · %s', async (actor) => {
    await expectFor(actor, ['dueño'])(deleteDoc(doc(dbAs(actor), EXERCISE_PATH)));
  });
});

// EJE-A22 (R4): los límites se aplican aunque se salteen las pantallas.
describe('exercises: forma del alta', () => {
  it('campos extra o faltantes se rechazan', async () => {
    await assertFails(create({ ...validExercise(), extra: 1 }));
    const { dolor: _, ...missing } = validExercise();
    await assertFails(create(missing));
  });

  it.each([
    [LIMITS.exerciseName.max, true],
    [LIMITS.exerciseName.max + 1, false],
    [0, false],
  ])('nombre de %s caracteres → %s', async (length, ok) => {
    await check(ok, create({ ...validExercise(), name: 'a'.repeat(length) }));
  });

  it('nombre de solo espacios se rechaza', async () => {
    await assertFails(create({ ...validExercise(), name: '   ' }));
  });

  it.each([
    [LIMITS.observacion.max, true],
    [LIMITS.observacion.max + 1, false],
  ])('observación de %s caracteres → %s', async (length, ok) => {
    await check(ok, create({ ...validExercise(), observacion: 'o'.repeat(length) }));
  });

  it('tipos: gimnastico y dolor booleanos, observación texto o null', async () => {
    await assertFails(create({ ...validExercise(), dolor: 'si' }));
    await assertFails(create({ ...validExercise(), gimnastico: 1 }));
    await assertFails(create({ ...validExercise(), observacion: 5 }));
    await assertFails(create({ ...validExercise(), name: 7 }));
  });

  it('createdAt y updatedAt tienen que ser la hora del servidor', async () => {
    await assertFails(create({ ...validExercise(), createdAt: Timestamp.fromMillis(0) }));
    await assertFails(create({ ...validExercise(), updatedAt: Timestamp.fromMillis(0) }));
  });

  it('current puede ser null (gimnástico sin marca)', async () => {
    await assertSucceeds(create({ ...validExercise(), current: null }));
    await assertSucceeds(
      setDoc(doc(dbAs('dueño'), `${EXERCISES_PATH}/ex3`), {
        ...validExercise(),
        current: { rmKg: null, reps: null, date: '2026-06-10' },
      }),
    );
  });

  const withCurrent = (current: Record<string, unknown>) =>
    create({
      ...validExercise(),
      current: { rmKg: null, reps: null, date: '2026-06-10', ...current },
    });

  it.each([
    [{ rmKg: LIMITS.rmKg.max }, true],
    [{ rmKg: 0.5 }, true],
    [{ rmKg: LIMITS.rmKg.max + 0.5 }, false],
    [{ rmKg: 0 }, false],
    [{ rmKg: '100' }, false],
    [{ reps: LIMITS.reps.max }, true],
    [{ reps: LIMITS.reps.max + 1 }, false],
    [{ reps: 0 }, false],
    [{ reps: 1.5 }, false],
    [{ date: '2026-02-30' }, false],
    [{ extra: 1 }, false],
  ])('current %o → %s', async (current, ok) => {
    await check(ok, withCurrent(current));
  });

  it('current sin una de sus claves se rechaza', async () => {
    await assertFails(create({ ...validExercise(), current: { rmKg: 100, date: '2026-06-10' } }));
  });
});

describe('exercises: modificación', () => {
  const update = (data: Record<string, unknown>) =>
    updateDoc(doc(dbAs('dueño'), EXERCISE_PATH), data);

  it('cada modificación lleva updatedAt = hora del servidor', async () => {
    await assertFails(update({ name: 'Snatch' }));
    await assertFails(update({ name: 'Snatch', updatedAt: Timestamp.fromMillis(0) }));
  });

  it('createdAt es inmutable', async () => {
    await assertFails(update({ createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
  });

  it('no se agregan ni se borran campos', async () => {
    await assertFails(update({ extra: 1, updatedAt: serverTimestamp() }));
    await assertFails(update({ observacion: deleteField(), updatedAt: serverTimestamp() }));
  });

  it('los límites valen también al modificar', async () => {
    await assertFails(
      update({ name: 'a'.repeat(LIMITS.exerciseName.max + 1), updatedAt: serverTimestamp() }),
    );
    await assertSucceeds(
      update({
        gimnastico: true,
        observacion: 'Cuidar rodilla',
        dolor: true,
        current: { rmKg: 110, reps: null, date: '2026-07-01' },
        updatedAt: serverTimestamp(),
      }),
    );
  });
});
