import { deleteApp } from 'firebase/app';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { collection, getDocs } from 'firebase/firestore';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { initFirebase } from '../../src/data/firebase/app';
import { DEMO_PROJECT_ID } from '../../src/data/firebase/config';
import { createExercisesRepository } from '../../src/data/firebase/exercisesRepository';
import type { ExercisesRepository } from '../../src/data/ports';

// Lo propio del adaptador que el contrato no ve: el estado en Firestore y el
// rechazo de una escritura por el servidor.
const services = initFirebase(
  { mode: 'emulators', projectId: DEMO_PROJECT_ID },
  { cache: 'memory' },
);

let uid: string;
let repo: ExercisesRepository;

beforeEach(async () => {
  const email = `atleta-${crypto.randomUUID()}@example.com`;
  ({
    user: { uid },
  } = await createUserWithEmailAndPassword(services.auth, email, 'secreto-123'));
  repo = createExercisesRepository(services, uid);
});

afterAll(async () => {
  await deleteApp(services.app);
});

const newExercise = async () => {
  const { value: id, synced } = await repo.create({
    name: 'Snatch',
    gimnastico: false,
    observacion: null,
    dolor: false,
    entry: { rmKg: 60, date: '2026-01-10' },
  });
  await synced;
  return id;
};

describe('ExercisesRepository sobre Firestore', () => {
  it('remove borra también los registros: no quedan huérfanos', async () => {
    const id = await newExercise();
    await (await repo.addEntry(id, { rmKg: 65, date: '2026-02-10' })).synced;
    await (await repo.remove(id)).synced;
    const orphans = await getDocs(
      collection(services.db, 'users', uid, 'exercises', id, 'entries'),
    );
    expect(orphans.size).toBe(0);
  });

  it('una escritura que el servidor rechaza hace fallar synced con SYNC_FAILED', async () => {
    // Renombrar un ejercicio inexistente: se aplica local, el servidor lo rechaza.
    const { synced } = await repo.rename('no-existe', 'Clean');
    await expect(synced).rejects.toMatchObject({ name: 'AppError', code: 'SYNC_FAILED' });
  });

  it('las validaciones rechazan antes de escribir, con AppError', async () => {
    const id = await newExercise();
    await expect(repo.addEntry(id, { rmKg: 2000, date: '2026-01-10' })).rejects.toMatchObject({
      code: 'VALIDATION',
    });
    await expect(
      repo.addEntry('no-existe', { rmKg: 70, date: '2026-01-10' }),
    ).rejects.toMatchObject({ name: 'AppError', code: 'ERROR' });
  });
});
