import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { exerciseRows, registerNewUser } from './helpers';

const LONG_NAME = 'Clean & Jerk desde bloques a la rodilla con pausa de tres se';

async function createExercise(page: Page, name: string): Promise<void> {
  await page.getByRole('link', { name: 'Nuevo ejercicio' }).click();
  await page.getByLabel('Nombre').fill(name);
  await page.getByLabel('RM (kg)').fill('100');
  await page.getByRole('button', { name: 'Guardar ejercicio' }).click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

// USO-A14: un título de 60 caracteres se corta y no tapa las acciones, a 320 px.
test('un nombre largo se corta en el encabezado sin tapar editar ni eliminar', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await registerNewUser(page);
  await createExercise(page, LONG_NAME);

  const title = page.getByRole('heading', { level: 1 });
  await expect(title).toHaveCount(1);
  expect(await title.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(true);
  const titleBox = await title.boundingBox();
  const edit = await page.getByRole('link', { name: 'Editar ejercicio' }).boundingBox();
  const remove = await page.getByRole('button', { name: 'Eliminar ejercicio' }).boundingBox();
  const right = (titleBox?.x ?? 0) + (titleBox?.width ?? 0);
  expect(right).toBeLessThanOrEqual(edit?.x ?? 0);
  for (const box of [edit, remove]) expect(box?.width).toBeGreaterThanOrEqual(44);
  // Nada empuja la página a lo ancho.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

// USO-A14: «‹» lleva a la pantalla de arriba aunque se haya entrado por un link directo.
test('«‹» va a la pantalla de arriba, no al historial', async ({ page }) => {
  await registerNewUser(page);
  await exerciseRows(page).filter({ hasText: 'Back SQ' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Back SQ' })).toBeVisible();
  await page.goto(page.url());
  await page.getByRole('link', { name: 'Volver a Ejercicios' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Tus ejercicios' })).toBeVisible();
});

// USO-A17: la lista está como se la dejó, con «‹» y con el atrás del celular, con y sin señal.
test('volver de un ejercicio conserva la búsqueda y la posición, también sin red', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 360, height: 420 });
  await registerNewUser(page);
  await expect(exerciseRows(page)).toHaveCount(11);
  const scrollY = () => page.evaluate(() => Math.round(window.scrollY));
  const openLast = async () => {
    const last = exerciseRows(page).last();
    await last.scrollIntoViewIfNeeded();
    const y = await scrollY();
    expect(y).toBeGreaterThan(200);
    const name = (await last.locator('.bv-row__name > span:first-child').textContent()) ?? '';
    await last.click();
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
    // Las demás pantallas abren arriba.
    expect(await scrollY()).toBe(0);
    return y;
  };

  let left = await openLast();
  await page.getByRole('link', { name: 'Volver a Ejercicios' }).click();
  await expect(exerciseRows(page)).toHaveCount(11);
  await expect.poll(scrollY).toBe(left);

  left = await openLast();
  await page.goBack();
  await expect(exerciseRows(page)).toHaveCount(11);
  await expect.poll(scrollY).toBe(left);

  await context.setOffline(true);
  await page.getByRole('searchbox', { name: 'Buscar ejercicio' }).fill('sq');
  await expect(exerciseRows(page)).toHaveCount(2);
  await exerciseRows(page).last().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Front SQ' })).toBeVisible();
  await page.getByRole('link', { name: 'Volver a Ejercicios' }).click();
  await expect(page.getByRole('searchbox', { name: 'Buscar ejercicio' })).toHaveValue('sq');
  await expect(exerciseRows(page)).toHaveCount(2);
});
