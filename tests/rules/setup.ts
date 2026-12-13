import {
  initializeTestEnvironment,
  type RulesTestContext,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, type Firestore, serverTimestamp, setDoc } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach } from 'vitest';
import firebaserc from '../../.firebaserc?raw';
import rules from '../../firestore.rules?raw';

// Entorno compartido de los tests de reglas (DATA-3). Cada test arranca con la
// base vacía y una dueña `alice` con perfil, un ejercicio `ex1` y un registro `en1`.

export const projectId: string = JSON.parse(firebaserc).projects.default;
export const OWNER = 'alice';
export const OTHER = 'bob';

export const USER_PATH = `users/${OWNER}`;
export const EXERCISES_PATH = `users/${OWNER}/exercises`;
export const EXERCISE_PATH = `${EXERCISES_PATH}/ex1`;
export const ENTRIES_PATH = `${EXERCISE_PATH}/entries`;
export const ENTRY_PATH = `${ENTRIES_PATH}/en1`;

export const validUser = () => ({
  alias: 'Atleta',
  createdAt: serverTimestamp(),
  schemaVersion: 1,
});

export const validExercise = () => ({
  name: 'Clean',
  gimnastico: false,
  observacion: null,
  dolor: false,
  current: { rmKg: 100, reps: null, date: '2026-06-10' },
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});

export const validEntry = () => ({
  rmKg: 100,
  reps: null,
  date: '2026-06-10',
  comment: null,
  createdAt: serverTimestamp(),
});

let env: RulesTestEnvironment;

export function setupRulesEnv() {
  beforeAll(async () => {
    env = await initializeTestEnvironment({ projectId, firestore: { rules } });
  });
  beforeEach(async () => {
    await env.clearFirestore();
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = modular(ctx);
      await setDoc(doc(db, USER_PATH), validUser());
      await setDoc(doc(db, EXERCISE_PATH), validExercise());
      await setDoc(doc(db, ENTRY_PATH), validEntry());
    });
  });
  afterAll(async () => {
    await env?.cleanup();
  });
}

export type Actor = 'dueño' | 'otro usuario' | 'anónimo';
export const ACTORS: readonly Actor[] = ['dueño', 'otro usuario', 'anónimo'];

export function dbAs(actor: Actor): Firestore {
  const ctx: RulesTestContext =
    actor === 'dueño'
      ? env.authenticatedContext(OWNER)
      : actor === 'otro usuario'
        ? env.authenticatedContext(OTHER)
        : env.unauthenticatedContext();
  return modular(ctx);
}

// rules-unit-testing tipa firestore() con la API compat; en runtime es la
// instancia que aceptan las funciones modulares (doc, getDoc, setDoc…).
function modular(ctx: RulesTestContext): Firestore {
  return ctx.firestore() as unknown as Firestore;
}

/** Prepara datos sin pasar por las reglas. */
export async function asAdmin(fn: (db: Firestore) => Promise<unknown>) {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await fn(modular(ctx));
  });
}
