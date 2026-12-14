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
  asAdmin,
  CATALOG_ID,
  dbAs,
  EXERCISE_PATH,
  EXERCISES_PATH,
  setupRulesEnv,
  validCatalogLink,
  validOwnExercise,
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
    await expectFor(actor, ['dueño'])(setDoc(doc(dbAs(actor), NEW_PATH), validOwnExercise()));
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
    await assertFails(create({ ...validOwnExercise(), extra: 1 }));
    const { dolor: _, ...missing } = validOwnExercise();
    await assertFails(create(missing));
  });

  it.each([
    [LIMITS.exerciseName.max, true],
    [LIMITS.exerciseName.max + 1, false],
    [0, false],
  ])('nombre de %s caracteres → %s', async (length, ok) => {
    await check(ok, create({ ...validOwnExercise(), name: 'a'.repeat(length) }));
  });

  it('nombre de solo espacios se rechaza', async () => {
    await assertFails(create({ ...validOwnExercise(), name: '   ' }));
  });

  it.each([
    [LIMITS.observacion.max, true],
    [LIMITS.observacion.max + 1, false],
  ])('observación de %s caracteres → %s', async (length, ok) => {
    await check(ok, create({ ...validOwnExercise(), observacion: 'o'.repeat(length) }));
  });

  it('tipos: gimnastico y dolor booleanos, observación texto o null', async () => {
    await assertFails(create({ ...validOwnExercise(), dolor: 'si' }));
    await assertFails(create({ ...validOwnExercise(), gimnastico: 1 }));
    await assertFails(create({ ...validOwnExercise(), observacion: 5 }));
    await assertFails(create({ ...validOwnExercise(), name: 7 }));
  });

  it('createdAt y updatedAt tienen que ser la hora del servidor', async () => {
    await assertFails(create({ ...validOwnExercise(), createdAt: Timestamp.fromMillis(0) }));
    await assertFails(create({ ...validOwnExercise(), updatedAt: Timestamp.fromMillis(0) }));
  });

  it('current puede ser null (gimnástico sin marca)', async () => {
    await assertSucceeds(create({ ...validOwnExercise(), current: null }));
    await assertSucceeds(
      setDoc(doc(dbAs('dueño'), `${EXERCISES_PATH}/ex3`), {
        ...validOwnExercise(),
        current: { rmKg: null, reps: null, date: '2026-06-10' },
      }),
    );
  });

  const withCurrent = (current: Record<string, unknown>) =>
    create({
      ...validOwnExercise(),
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
    await assertFails(
      create({ ...validOwnExercise(), current: { rmKg: 100, date: '2026-06-10' } }),
    );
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

// R4' (009 tech §4): propio (`source: 'own'`) o vínculo al catálogo (`source: 'catalog'`).
describe('exercises: propio y vínculo al catálogo (v2)', () => {
  const LINK_PATH = `${EXERCISES_PATH}/${CATALOG_ID}`;
  const createLink = (data: Record<string, unknown>, path = LINK_PATH) =>
    setDoc(doc(dbAs('dueño'), path), data);
  const seedLink = () =>
    asAdmin((db) => setDoc(doc(db, LINK_PATH), { ...validCatalogLink(), current: null }));

  it('un propio sin source o con source desconocido se rechaza', async () => {
    const { source: _, ...withoutSource } = validOwnExercise();
    await assertFails(create(withoutSource));
    await assertFails(create({ ...validOwnExercise(), source: 'profe' }));
  });

  it('el vínculo con el mismo id que un ítem del catálogo pasa', async () => {
    await assertSucceeds(createLink(validCatalogLink()));
    await assertSucceeds(
      setDoc(doc(dbAs('dueño'), `${EXERCISES_PATH}/back-sq-2`), validOwnExercise()),
    );
  });

  it('el vínculo a un ítem del catálogo que no existe se rechaza', async () => {
    await assertFails(createLink(validCatalogLink(), `${EXERCISES_PATH}/no-existe`));
  });

  it('el vínculo no lleva datos propios ni campos de más', async () => {
    await assertFails(createLink({ ...validCatalogLink(), name: 'Back SQ' }));
    await assertFails(createLink({ ...validCatalogLink(), dolor: false }));
    const { current: _, ...missing } = validCatalogLink();
    await assertFails(createLink(missing));
  });

  it('el vínculo valida current y la hora del servidor como el propio', async () => {
    await assertFails(
      createLink({ ...validCatalogLink(), current: { rmKg: 0, reps: null, date: '2026-06-10' } }),
    );
    await assertFails(createLink({ ...validCatalogLink(), createdAt: Timestamp.fromMillis(0) }));
    await assertSucceeds(createLink({ ...validCatalogLink(), current: null }));
  });

  it('otro usuario no crea un vínculo en mis ejercicios', async () => {
    await assertFails(setDoc(doc(dbAs('otro usuario'), LINK_PATH), validCatalogLink()));
  });

  it('vínculo → vínculo: actualizar la marca vigente', async () => {
    await seedLink();
    await assertSucceeds(
      updateDoc(doc(dbAs('dueño'), LINK_PATH), {
        current: { rmKg: 120, reps: null, date: '2026-07-01' },
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it('vínculo → propio (Conservar) pasa con la forma completa del propio', async () => {
    await seedLink();
    await assertSucceeds(
      updateDoc(doc(dbAs('dueño'), LINK_PATH), {
        source: 'own',
        name: 'Back SQ',
        gimnastico: false,
        observacion: null,
        dolor: false,
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it('vínculo → propio sin los datos del propio se rechaza', async () => {
    await seedLink();
    await assertFails(
      updateDoc(doc(dbAs('dueño'), LINK_PATH), { source: 'own', updatedAt: serverTimestamp() }),
    );
  });

  it('propio → vínculo se niega, aunque el id exista en el catálogo', async () => {
    await asAdmin((db) => setDoc(doc(db, LINK_PATH), validOwnExercise()));
    await assertFails(
      updateDoc(doc(dbAs('dueño'), LINK_PATH), {
        source: 'catalog',
        name: deleteField(),
        gimnastico: deleteField(),
        observacion: deleteField(),
        dolor: deleteField(),
        updatedAt: serverTimestamp(),
      }),
    );
  });
});
