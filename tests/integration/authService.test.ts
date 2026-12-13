import { deleteApp } from 'firebase/app';
import { doc, getDoc } from 'firebase/firestore';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { initFirebase } from '../../src/data/firebase/app';
import { createAuthService } from '../../src/data/firebase/authService';
import { DEMO_PROJECT_ID, EMULATORS } from '../../src/data/firebase/config';
import type { AuthUser } from '../../src/data/ports';

// DATA-4 contra el emulador de Auth: lo que el mock no puede probar (códigos
// reales del proveedor, emails de verificación y reset, sesión y logout).
const services = initFirebase(
  { mode: 'emulators', projectId: DEMO_PROJECT_ID },
  { cache: 'memory' },
);
const auth = createAuthService({
  auth: services.auth,
  clearLocalData: () => services.clearLocalData(),
  isStandalone: () => false,
});

const emulatorApi = `${EMULATORS.auth}/emulator/v1/projects/${DEMO_PROJECT_ID}`;
const PASSWORD = 'secreto-123';

type OobCode = { email: string; requestType: string };
async function oobCodesFor(email: string): Promise<string[]> {
  const res = await fetch(`${emulatorApi}/oobCodes`);
  const { oobCodes } = (await res.json()) as { oobCodes: OobCode[] };
  return oobCodes.filter((c) => c.email === email).map((c) => c.requestType);
}

const newEmail = () => `atleta-${crypto.randomUUID()}@example.com`;

async function registered(): Promise<{ email: string; user: AuthUser }> {
  const email = newEmail();
  const user = await auth.registerWithEmail({ email, password: PASSWORD, alias: 'Atleta' });
  return { email, user };
}

beforeEach(async () => {
  await auth.signOut();
});

afterAll(async () => {
  await deleteApp(services.app);
});

describe('AuthService sobre el emulador', () => {
  // IDN-A7
  it('registro: crea la cuenta con el email normalizado y envía la verificación', async () => {
    const email = newEmail();
    const user = await auth.registerWithEmail({
      email: `  ${email.toUpperCase()} `,
      password: PASSWORD,
      alias: 'Atleta',
    });
    expect(user).toMatchObject({
      email,
      emailVerified: false,
      displayName: 'Atleta',
      provider: 'password',
    });
    expect(await oobCodesFor(email)).toContain('VERIFY_EMAIL');
    // Respaldo del alias en Auth (revisión final FE-1, I1): lo ve el servidor.
    await services.auth.currentUser?.reload();
    expect(services.auth.currentUser?.displayName).toBe('Atleta');
  });

  it('email repetido → EMAIL_TAKEN con error de campo', async () => {
    const { email } = await registered();
    await expect(
      auth.registerWithEmail({ email, password: PASSWORD, alias: 'Otro' }),
    ).rejects.toMatchObject({ code: 'EMAIL_TAKEN', fields: { email: [expect.any(String)] } });
  });

  it('contraseña mala y email inexistente dan el mismo error', async () => {
    const { email } = await registered();
    const wrong = await auth.signInWithEmail(email, 'otra-clave-99').catch((e: unknown) => e);
    const missing = await auth.signInWithEmail(newEmail(), PASSWORD).catch((e: unknown) => e);
    expect(wrong).toMatchObject({ code: 'BAD_CREDENTIALS' });
    expect(missing).toMatchObject({ code: 'BAD_CREDENTIALS' });
    expect((wrong as Error).message).toBe((missing as Error).message);
  });

  it('el reset resuelve exista o no el email, y solo envía si existe', async () => {
    const { email } = await registered();
    const nobody = newEmail();
    await expect(auth.sendPasswordReset(nobody)).resolves.toBeUndefined();
    await expect(auth.sendPasswordReset(email)).resolves.toBeUndefined();
    expect(await oobCodesFor(email)).toContain('PASSWORD_RESET');
    expect(await oobCodesFor(nobody)).toEqual([]);
  });

  it('onChange sigue la sesión: usuario al entrar, null al salir', async () => {
    const { email } = await registered();
    const seen: (string | null)[] = [];
    const off = auth.onChange((u) => seen.push(u?.email ?? null));
    await auth.signOut();
    await auth.signInWithEmail(email, PASSWORD);
    await auth.signOut();
    off();
    expect(seen.slice(-3)).toEqual([null, email, null]);
  });

  it('signOut reemplaza Firestore por una instancia nueva y usable', async () => {
    await registered();
    const before = services.db;
    await auth.signOut();
    expect(services.db).not.toBe(before);
    const { user } = await registered();
    await expect(getDoc(doc(services.db, 'users', user.uid))).resolves.toBeDefined();
  });

  it('reautenticar: contraseña correcta resuelve, incorrecta es BAD_CREDENTIALS', async () => {
    await registered();
    await expect(auth.reauthenticate(PASSWORD)).resolves.toBeUndefined();
    await expect(auth.reauthenticate('otra-clave-99')).rejects.toMatchObject({
      code: 'BAD_CREDENTIALS',
    });
  });

  it('deleteAccount borra la cuenta: no se puede volver a entrar', async () => {
    const { email } = await registered();
    await auth.deleteAccount();
    expect(services.auth.currentUser).toBeNull();
    await expect(auth.signInWithEmail(email, PASSWORD)).rejects.toMatchObject({
      code: 'BAD_CREDENTIALS',
    });
  });
});
