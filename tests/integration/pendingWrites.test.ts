import { deleteApp, initializeApp } from 'firebase/app';
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import {
  connectFirestoreEmulator,
  disableNetwork,
  doc,
  enableNetwork,
  getDoc,
  getFirestore,
} from 'firebase/firestore';
import { afterAll, describe, expect, it } from 'vitest';
import { initFirebase } from '../../src/data/firebase/app';
import { DEMO_PROJECT_ID, EMULATORS } from '../../src/data/firebase/config';
import { createFirebaseRepositories } from '../../src/data/firebase/repositories';
import type { ExerciseListItem } from '../../src/domain/models';
import { nextEmission } from '../../src/test/contracts/dataContract';

// 006 tech §6 (OFF-A2, A3) con la composición real de la app: el tracker cuenta
// las escrituras sin red y vuelve a 0 al sincronizar; otra instancia lee el dato.
const services = initFirebase(
  { mode: 'emulators', projectId: DEMO_PROJECT_ID },
  { cache: 'memory' },
);
const repos = createFirebaseRepositories(services);

// "Otro dispositivo": una app de Firebase aparte, con su propia caché.
const other = initializeApp(
  { projectId: DEMO_PROJECT_ID, apiKey: 'demo-api-key' },
  'otro-dispositivo',
);
const otherAuth = getAuth(other);
connectAuthEmulator(otherAuth, EMULATORS.auth, { disableWarnings: true });
const otherDb = getFirestore(other);
connectFirestoreEmulator(otherDb, EMULATORS.firestore.host, EMULATORS.firestore.port);

afterAll(async () => {
  await enableNetwork(services.db);
  await Promise.all([deleteApp(services.app), deleteApp(other)]);
});

describe('escrituras pendientes con la composición de la app', () => {
  it('sin red: count > 0 y pending; con red: synced, count 0 y otra instancia lo lee', async () => {
    const email = `atleta-${crypto.randomUUID()}@example.com`;
    const { user } = await createUserWithEmailAndPassword(services.auth, email, 'secreto-123');
    const exercises = repos.exercises(user.uid);
    const off = exercises.watchList(
      () => {},
      () => {},
    );

    await disableNetwork(services.db);
    const { value: id, synced } = await exercises.create({
      name: 'Deadlift',
      gimnastico: false,
      observacion: null,
      dolor: false,
      entry: { rmKg: 140, date: '2026-06-10' },
    });
    const { synced: entrySynced } = await exercises.addEntry(id, { rmKg: 150, date: '2026-06-11' });
    expect(repos.pending.count()).toBe(2);
    const offline = await nextEmission<ExerciseListItem[]>(
      (d, e) => exercises.watchList(d, e),
      (items) => items[0]?.currentRm?.rmKg === 150,
    );
    expect(offline.meta.pending).toBe(true);

    await enableNetwork(services.db);
    await Promise.all([synced, entrySynced]);
    expect(repos.pending.count()).toBe(0);
    const online = await nextEmission<ExerciseListItem[]>(
      (d, e) => exercises.watchList(d, e),
      (items, meta) => items.length === 1 && !meta.pending,
    );
    expect(online.value[0]?.currentRm).toEqual({ rmKg: 150, date: '2026-06-11' });
    off();

    await signInWithEmailAndPassword(otherAuth, email, 'secreto-123');
    const remote = await getDoc(doc(otherDb, 'users', user.uid, 'exercises', id));
    expect(remote.data()).toMatchObject({
      name: 'Deadlift',
      current: { rmKg: 150, reps: null, date: '2026-06-11' },
    });
  });
});
