import {
  initializeTestEnvironment,
  type RulesTestContext,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, type Firestore, serverTimestamp, setDoc } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach } from 'vitest';
import firebaserc from '../../.firebaserc?raw';
import rules from '../../firestore.rules?raw';

// Entorno compartido de los tests de reglas (DATA-3, DATA-8). Cada test arranca con la
// base vacía y una dueña `alice` con perfil, un ejercicio propio `ex1` y un registro `en1`;
// la admin `carla` (admins/carla) y un ítem del catálogo `back-sq`.

export const projectId: string = JSON.parse(firebaserc).projects.default;
export const OWNER = 'alice';
export const OTHER = 'bob';
export const ADMIN = 'carla';

export const ADMIN_DOC_PATH = `admins/${ADMIN}`;
export const CATALOG_PATH = 'catalog';
export const CATALOG_ID = 'back-sq';
export const CATALOG_ITEM_PATH = `${CATALOG_PATH}/${CATALOG_ID}`;

/** Código de acceso (spec 016): lo público y el secreto. */
export const ACCESS_PATH = 'access/current';
export const SECRET_PATH = 'accessSecret/current';

export const USER_PATH = `users/${OWNER}`;
export const EXERCISES_PATH = `users/${OWNER}/exercises`;
export const EXERCISE_PATH = `${EXERCISES_PATH}/ex1`;
export const ENTRIES_PATH = `${EXERCISE_PATH}/entries`;
export const ENTRY_PATH = `${ENTRIES_PATH}/en1`;

export const validUser = () => ({
  alias: 'Atleta',
  createdAt: serverTimestamp(),
  schemaVersion: 2,
});

/** Ejercicio propio (R4'): la forma de la v1 más `source`. */
export const validOwnExercise = () => ({
  source: 'own',
  name: 'Clean',
  gimnastico: false,
  observacion: null,
  dolor: false,
  current: { rmKg: 100, reps: null, date: '2026-06-10' },
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});

/** Vínculo a un ejercicio del catálogo (R4'): mismo id que `catalog/{id}`, sin datos propios. */
export const validCatalogLink = () => ({
  source: 'catalog',
  current: { rmKg: 100, reps: null, date: '2026-06-10' },
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});

/** Ejercicio del catálogo (R7). */
export const validCatalogItem = () => ({
  name: 'Back SQ',
  gimnastico: false,
  observacion: null,
  deleted: false,
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});

export const validAccess = (version = 1) => ({
  version,
  message: null,
  publishedAt: serverTimestamp(),
});

/** Código publicado, sin pasar por las reglas. */
export async function withCode(code: string, version = 1) {
  await asAdmin(async (db) => {
    await setDoc(doc(db, ACCESS_PATH), validAccess(version));
    await setDoc(doc(db, SECRET_PATH), { code, version });
  });
}

/** Lo que escribe el atleta en su perfil al cargar un código. */
export const redeemFields = (code: string, version = 1) => ({
  accessCode: code,
  accessVersion: version,
  accessAt: serverTimestamp(),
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
      await setDoc(doc(db, EXERCISE_PATH), validOwnExercise());
      await setDoc(doc(db, ENTRY_PATH), validEntry());
      await setDoc(doc(db, ADMIN_DOC_PATH), {});
      await setDoc(doc(db, CATALOG_ITEM_PATH), validCatalogItem());
    });
  });
  afterAll(async () => {
    // El catálogo es global: sin vaciar, `catalog/back-sq` aparecería en la lista de
    // los tests de integración que corren después contra el mismo emulador.
    await env?.clearFirestore();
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

/** Contexto autenticado como `uid`, o anónimo con `null` (catálogo y admins). */
export function dbFor(uid: string | null): Firestore {
  return modular(uid ? env.authenticatedContext(uid) : env.unauthenticatedContext());
}

/** Prepara datos sin pasar por las reglas. */
export async function asAdmin(fn: (db: Firestore) => Promise<unknown>) {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await fn(modular(ctx));
  });
}
