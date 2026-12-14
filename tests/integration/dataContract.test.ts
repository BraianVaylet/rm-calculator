import { deleteApp } from 'firebase/app';
import { createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { afterAll } from 'vitest';
import { createAccountRepository } from '../../src/data/firebase/accountRepository';
import { initFirebase } from '../../src/data/firebase/app';
import { DEMO_PROJECT_ID } from '../../src/data/firebase/config';
import { createExercisesRepository } from '../../src/data/firebase/exercisesRepository';
import { runDataContract } from '../../src/test/contracts/dataContract';
import { emulatorAdmin } from './emulatorAdmin';

// DATA-6: los adaptadores de Firebase cumplen el mismo contrato que el fake en
// memoria (DATA-1), contra los emuladores y con las reglas reales. Desde DATA-10
// la lista suma el catálogo global: cada test arranca con Firestore vacío.
const services = initFirebase(
  { mode: 'emulators', projectId: DEMO_PROJECT_ID },
  { cache: 'memory' },
);
const admin = emulatorAdmin(services);

afterAll(async () => {
  await admin.clearFirestore();
  await deleteApp(services.app);
});

runDataContract('Firebase (emuladores)', async () => {
  await signOut(services.auth);
  await admin.clearFirestore();
  const email = `atleta-${crypto.randomUUID()}@example.com`;
  const { user } = await createUserWithEmailAndPassword(services.auth, email, 'secreto-123');
  return {
    uid: user.uid,
    account: createAccountRepository(services),
    exercises: createExercisesRepository(services, user.uid),
    putCatalogItem: admin.putCatalogItem,
  };
});
