import { type APIRequestContext, expect, type Locator, type Page } from '@playwright/test';

/** Proyecto `demo-` de los emuladores (Art. V): nunca el real. */
const FIRESTORE_REST =
  'http://127.0.0.1:8080/v1/projects/demo-rm-calculator/databases/(default)/documents';

/** Solo existe en el emulador: salta las reglas. */
const OWNER = { Authorization: 'Bearer owner' };

const AUTH_SIGN_UP =
  'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo';

/**
 * Crea una cuenta en el emulador de Auth, la marca en `admins/{uid}` como haría el autor
 * desde la consola (`Bearer owner` solo existe en el emulador) y entra por la UI.
 */
export async function signInAsAdmin(page: Page, request: APIRequestContext): Promise<void> {
  const email = `profe-${crypto.randomUUID()}@example.test`;
  const password = crypto.randomUUID();
  const signUp = await request.post(AUTH_SIGN_UP, {
    data: { email, password, returnSecureToken: true },
  });
  expect(signUp.ok()).toBe(true);
  const { localId } = (await signUp.json()) as { localId: string };

  const admin = await request.patch(`${FIRESTORE_REST}/admins/${localId}`, {
    headers: OWNER,
    data: { fields: {} },
  });
  expect(admin.ok()).toBe(true);

  await signIn(page, { email, password });
}

export type Credentials = { email: string; password: string };

export async function signIn(page: Page, { email, password }: Credentials): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Contraseña').fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Tus ejercicios' })).toBeVisible();
}

/** Registra un usuario nuevo por la UI y espera la Home. Email único y contraseña de un solo uso. */
export async function registerNewUser(page: Page, alias = 'E2E'): Promise<Credentials> {
  const email = `e2e-${crypto.randomUUID()}@example.test`;
  const password = crypto.randomUUID();
  await page.goto('/register');
  await page.locator('input[name=alias]').fill(alias);
  await page.locator('input[name=email]').fill(email);
  await page.locator('input[name=password]').fill(password);
  await page.locator('input[name=confirm]').fill(password);
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Tus ejercicios' })).toBeVisible();
  return { email, password };
}

/**
 * Suma un ejercicio al catálogo, como el profe. Es compartido: lo usan solo los specs del
 * proyecto `catalog-changes`.
 */
export async function addToCatalog(request: APIRequestContext, name: string): Promise<string> {
  const id = `e2e-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const created = await request.patch(`${FIRESTORE_REST}/catalog/${id}`, {
    headers: OWNER,
    data: {
      fields: {
        name: { stringValue: name },
        gimnastico: { booleanValue: false },
        observacion: { nullValue: null },
        deleted: { booleanValue: false },
        createdAt: { timestampValue: now },
        updatedAt: { timestampValue: now },
      },
    },
  });
  expect(created.ok()).toBe(true);
  return id;
}

/** El borrado lógico del profe. */
export async function removeFromCatalog(request: APIRequestContext, id: string): Promise<void> {
  const removed = await request.patch(
    `${FIRESTORE_REST}/catalog/${id}?updateMask.fieldPaths=deleted&updateMask.fieldPaths=updatedAt`,
    {
      headers: OWNER,
      data: {
        fields: {
          deleted: { booleanValue: true },
          updatedAt: { timestampValue: new Date().toISOString() },
        },
      },
    },
  );
  expect(removed.ok()).toBe(true);
}

/** Deja la app como antes de publicar un código. Los clientes no pueden: las reglas lo niegan. */
export async function unpublishAccessCode(request: APIRequestContext): Promise<void> {
  for (const path of ['access/current', 'accessSecret/current']) {
    const removed = await request.delete(`${FIRESTORE_REST}/${path}`, { headers: OWNER });
    expect(removed.ok()).toBe(true);
  }
}

/** Desde la Home: abre el ejercicio, registra un RM y vuelve a la Home. */
export async function registerRm(page: Page, exercise: string, kg: number): Promise<void> {
  await exerciseRows(page).filter({ hasText: exercise }).click();
  await expect(page.getByRole('heading', { level: 1, name: exercise })).toBeVisible();
  // USO-A12: sin marcas, el formulario ya está abierto.
  await page.getByLabel('RM (kg)').fill(String(kg));
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect(page.getByRole('img', { name: new RegExp(`de ${kg} kg`) })).toBeVisible();
  await page.getByRole('link', { name: 'Volver a Ejercicios' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Tus ejercicios' })).toBeVisible();
}

/** Filas de ejercicio de la Home (cada fila es un link al detalle). */
export function exerciseRows(page: Page): Locator {
  return page.locator('a.bv-row');
}

/** Toca y cuenta: el criterio de éxito de 000 se mide en toques desde la Home. */
export function tapCounter() {
  let count = 0;
  return {
    async tap(target: Locator) {
      count += 1;
      await target.tap();
    },
    get count() {
      return count;
    },
  };
}

/** FUN-A1: el documento no es más ancho que la ventana. */
export async function expectNoHorizontalScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, `scroll horizontal en ${page.url()}`).toBeLessThanOrEqual(0);
}

/** Registros con ese comentario guardados en el emulador, leídos con privilegios de dueño. */
export async function countEntriesWithComment(
  request: APIRequestContext,
  comment: string,
): Promise<number> {
  const response = await request.post(`${FIRESTORE_REST}:runQuery`, {
    headers: OWNER,
    data: {
      structuredQuery: {
        from: [{ collectionId: 'entries', allDescendants: true }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'comment' },
            op: 'EQUAL',
            value: { stringValue: comment },
          },
        },
      },
    },
  });
  expect(response.ok()).toBe(true);
  const rows = (await response.json()) as { document?: unknown }[];
  return rows.filter((row) => row.document !== undefined).length;
}
