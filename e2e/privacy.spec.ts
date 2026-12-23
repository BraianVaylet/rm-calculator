import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { exerciseRows, registerNewUser, registerRm, signInAsAdmin } from './helpers';

/** Dónde aparece `text` en lo que el navegador guardó de la app. */
const storedIn = (page: Page, text: string) =>
  page.evaluate(async (needle) => {
    const found: string[] = [];
    for (const [name, storage] of Object.entries({ localStorage, sessionStorage })) {
      for (const [key, value] of Object.entries(storage)) {
        if (`${key} ${value}`.includes(needle)) found.push(`${name}: ${key}`);
      }
    }
    const done = <T>(request: IDBRequest<T>) =>
      new Promise<T>((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    for (const { name } of await indexedDB.databases()) {
      if (!name) continue;
      const db = await done(indexedDB.open(name));
      for (const store of db.objectStoreNames) {
        const rows = await done(db.transaction(store).objectStore(store).getAll());
        if (JSON.stringify(rows).includes(needle)) found.push(`${name}: ${store}`);
      }
      db.close();
    }
    return found;
  }, text);

async function signOut(page: Page) {
  await page.goto('/cuenta');
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Iniciá sesión' })).toBeVisible();
}

// MEJ-A8, LEC-A11: en un teléfono compartido no queda nada de quien salió. SEC-7: tampoco sus
// series, que viajan en las copias del RM.
test('al cerrar sesión no queda nada del atleta en el dispositivo', async ({ page }) => {
  const alias = `Atleta ${crypto.randomUUID().slice(0, 8)}`;
  await registerNewUser(page, alias);
  await registerRm(page, 'Back SQ', 137.5);
  await exerciseRows(page).filter({ hasText: 'Back SQ' }).click();
  await expect(page.getByRole('heading', { name: 'Historial' })).toBeVisible();
  const series = page.getByRole('region', { name: /^Mis Series/ });
  await series.getByRole('button', { name: 'Mis Series' }).click();
  await series.getByLabel('Repeticiones').fill('5');
  await series.getByLabel('Carga (kg)').fill('61,25');
  await series.getByRole('button', { name: 'Agregar serie' }).click();
  await expect(series.getByRole('listitem')).toHaveCount(1);
  // Sin esto, el test pasaría igual si no se guardara nada o si la búsqueda no anduviera.
  expect(await storedIn(page, alias)).not.toEqual([]);
  expect(await storedIn(page, '137.5')).not.toEqual([]);
  // En las dos copias: la de Firestore y la que muestra el detalle al abrir.
  await expect.poll(async () => (await storedIn(page, '61.25')).length).toBeGreaterThan(1);

  await signOut(page);
  await expect.poll(() => storedIn(page, alias)).toEqual([]);
  await expect.poll(() => storedIn(page, '137.5')).toEqual([]);
  await expect.poll(() => storedIn(page, '61.25')).toEqual([]);
});

test('al eliminar la cuenta tampoco queda nada', async ({ page }) => {
  const alias = `Atleta ${crypto.randomUUID().slice(0, 8)}`;
  const { password } = await registerNewUser(page, alias);
  await registerRm(page, 'Back SQ', 137.5);
  await page.goto('/cuenta');
  await page.getByRole('button', { name: 'Eliminar cuenta' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Eliminar cuenta' }).click();
  await page.getByLabel('Contraseña').fill(password);
  await page.getByRole('button', { name: 'Confirmar y eliminar' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Iniciá sesión' })).toBeVisible();
  await expect.poll(() => storedIn(page, alias)).toEqual([]);
  await expect.poll(() => storedIn(page, '137.5')).toEqual([]);
});

test('al cerrar sesión no queda nada de los atletas en el teléfono del profe', async ({
  page,
  openDevice,
  request,
}) => {
  const alias = `Atleta ${crypto.randomUUID().slice(0, 8)}`;
  const athlete = await openDevice();
  await registerNewUser(athlete, alias);
  await registerRm(athlete, 'Back SQ', 90);

  await signInAsAdmin(page, request);
  await page.goto('/estadisticas');
  await page.getByText('Atletas', { exact: true }).click();
  await page.getByRole('list', { name: 'Atletas' }).getByText(alias).click();
  await expect(page.getByRole('heading', { level: 1, name: alias })).toBeVisible();
  expect(await storedIn(page, alias)).not.toEqual([]);

  await signOut(page);
  await expect.poll(() => storedIn(page, alias)).toEqual([]);
});

test('con otra pestaña abierta tampoco queda nada', async ({ page, context }) => {
  const alias = `Atleta ${crypto.randomUUID().slice(0, 8)}`;
  await registerNewUser(page, alias);
  await registerRm(page, 'Back SQ', 90);
  const second = await context.newPage();
  await second.goto('/');
  await expect(exerciseRows(second).first()).toBeVisible();

  await signOut(page);
  await expect(second.getByRole('heading', { level: 1, name: 'Iniciá sesión' })).toBeVisible();
  await expect.poll(() => storedIn(page, alias)).toEqual([]);
});
