import {
  assertFails,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import firebaserc from '../../.firebaserc?raw';
import rules from '../../firestore.rules?raw';

// INF-2: hasta DATA-3 las reglas niegan todo, también al dueño.
const projectId: string = JSON.parse(firebaserc).projects.default;

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId, firestore: { rules } });
});

beforeEach(async () => {
  await env.clearFirestore();
});

afterAll(async () => {
  await env?.cleanup();
});

describe('entorno de tests', () => {
  it('usa un proyecto demo-: no puede tocar recursos reales (Art. V)', () => {
    expect(projectId).toMatch(/^demo-/);
  });
});

describe('firestore.rules deny-all', () => {
  it('niega la lectura anónima', async () => {
    const db = env.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(db, 'users/u1')));
  });

  it('niega la lectura del dueño', async () => {
    const db = env.authenticatedContext('u1').firestore();
    await assertFails(getDoc(doc(db, 'users/u1')));
  });

  it('niega la escritura del dueño', async () => {
    const db = env.authenticatedContext('u1').firestore();
    await assertFails(setDoc(doc(db, 'users/u1'), { alias: 'Atleta' }));
  });
});
