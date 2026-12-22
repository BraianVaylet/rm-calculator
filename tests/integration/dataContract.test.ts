import { deleteApp } from 'firebase/app';
import { createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { afterAll } from 'vitest';
import { createAccountRepository } from '../../src/data/firebase/accountRepository';
import { initFirebase } from '../../src/data/firebase/app';
import { createCatalogSource } from '../../src/data/firebase/catalogSource';
import { DEMO_PROJECT_ID } from '../../src/data/firebase/config';
import { createExercisesRepository } from '../../src/data/firebase/exercisesRepository';
import { createLocalSnapshot, createMemoryStorage } from '../../src/data/localSnapshot';
import { runDataContract } from '../../src/test/contracts/dataContract';
import { emulatorAdmin } from './emulatorAdmin';

// DATA-6: los adaptadores de Firebase cumplen el mismo contrato que el fake en
// memoria (DATA-1), contra los emuladores y con las reglas reales. Desde DATA-10
// la lista suma el catálogo global: cada test arranca con Firestore vacío. Desde DATA-22 y
// DATA-23 se corre también con las copias del dispositivo, que es como lo usa la app: no
// deben cambiar nada de lo que se ve.
const services = initFirebase(
  { mode: 'emulators', projectId: DEMO_PROJECT_ID },
  { cache: 'memory' },
);
const admin = emulatorAdmin(services);

afterAll(async () => {
  await admin.clearFirestore();
  await deleteApp(services.app);
});

const withCopies = () => {
  const copies = createLocalSnapshot(createMemoryStorage());
  return { copies, catalog: createCatalogSource(services, copies) };
};

for (const [name, sources] of [
  ['Firebase (emuladores)', () => undefined],
  ['Firebase con copias en el dispositivo (LEC-A8, A10)', withCopies],
] as const) {
  runDataContract(name, async () => {
    await signOut(services.auth);
    await admin.clearFirestore();
    const email = `atleta-${crypto.randomUUID()}@example.com`;
    const { user } = await createUserWithEmailAndPassword(services.auth, email, 'secreto-123');
    return {
      uid: user.uid,
      account: createAccountRepository(services),
      exercises: createExercisesRepository(services, user.uid, sources()),
      putCatalogItem: admin.putCatalogItem,
    };
  });
}
