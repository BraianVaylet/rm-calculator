import { deleteApp } from 'firebase/app';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { afterAll, describe, expect, it } from 'vitest';
import { initFirebase } from '../../src/data/firebase/app';
import { DEMO_PROJECT_ID } from '../../src/data/firebase/config';

// DATA-2: la inicialización apunta a los emuladores. Si apuntara al proyecto
// real, el alta de usuario fallaría (proyecto demo inexistente) y la lectura
// del perfil ajeno no daría permission-denied de las reglas locales.
const services = initFirebase(
  { mode: 'emulators', projectId: DEMO_PROJECT_ID },
  { cache: 'memory' },
);

afterAll(async () => {
  await deleteApp(services.app);
});

describe('initFirebase con emuladores', () => {
  it('usa el proyecto demo', () => {
    expect(services.app.options.projectId).toBe(DEMO_PROJECT_ID);
  });

  it('Auth habla con el emulador y Firestore aplica las reglas locales', async () => {
    const email = `atleta-${crypto.randomUUID()}@example.com`;
    const { user } = await createUserWithEmailAndPassword(services.auth, email, 'secreto-123');
    expect(user.uid).not.toBe('');
    await expect(getDoc(doc(services.db, 'users', 'otro-usuario'))).rejects.toMatchObject({
      code: 'permission-denied',
    });
  });
});
