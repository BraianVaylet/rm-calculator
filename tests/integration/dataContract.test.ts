import { deleteApp } from 'firebase/app';
import { createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { afterAll } from 'vitest';
import { createAccountRepository } from '../../src/data/firebase/accountRepository';
import { initFirebase } from '../../src/data/firebase/app';
import { DEMO_PROJECT_ID } from '../../src/data/firebase/config';
import { createExercisesRepository } from '../../src/data/firebase/exercisesRepository';
import { runDataContract } from '../../src/test/contracts/dataContract';

// DATA-6: los adaptadores de Firebase cumplen el mismo contrato que el fake en
// memoria (DATA-1), contra los emuladores y con las reglas reales.
const services = initFirebase(
  { mode: 'emulators', projectId: DEMO_PROJECT_ID },
  { cache: 'memory' },
);

afterAll(async () => {
  await deleteApp(services.app);
});

runDataContract('Firebase (emuladores)', async () => {
  await signOut(services.auth);
  const email = `atleta-${crypto.randomUUID()}@example.com`;
  const { user } = await createUserWithEmailAndPassword(services.auth, email, 'secreto-123');
  return {
    uid: user.uid,
    account: createAccountRepository(services),
    exercises: createExercisesRepository(services, user.uid),
  };
});
