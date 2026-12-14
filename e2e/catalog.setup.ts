import { expect, test as setup } from '@playwright/test';
import { exerciseRows } from './helpers';

// TEST-3 / REL-2 paso 4: el catálogo lo precarga el profe al entrar (CAT-A2). Corre una vez,
// antes de los dos dispositivos: crea la cuenta del profe en el emulador de Auth, la marca en
// `admins/{uid}` como haría el autor desde la consola (`Bearer owner` solo existe en el
// emulador) y entra por la UI para que la app siembre los 11 ejercicios base.
const AUTH_SIGN_UP =
  'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo';
const FIRESTORE_REST =
  'http://127.0.0.1:8080/v1/projects/demo-rm-calculator/databases/(default)/documents';

setup('el profe precarga el catálogo', async ({ page, request }) => {
  const email = `profe-${crypto.randomUUID()}@example.test`;
  const password = crypto.randomUUID();
  const signUp = await request.post(AUTH_SIGN_UP, {
    data: { email, password, returnSecureToken: true },
  });
  expect(signUp.ok()).toBe(true);
  const { localId } = (await signUp.json()) as { localId: string };

  const admin = await request.patch(`${FIRESTORE_REST}/admins/${localId}`, {
    headers: { Authorization: 'Bearer owner' },
    data: { fields: {} },
  });
  expect(admin.ok()).toBe(true);

  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Contraseña').fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Tus ejercicios' })).toBeVisible();
  await expect(exerciseRows(page)).toHaveCount(11, { timeout: 20_000 });
});
