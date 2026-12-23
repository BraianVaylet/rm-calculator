import { expect, test } from './fixtures';
import { exerciseRows, expectNoHorizontalScroll, registerNewUser, registerRm } from './helpers';

const rowNames = (page: import('@playwright/test').Page) =>
  exerciseRows(page).locator('.bv-row__name > span:first-child').allTextContents();

// EJE-A23, EJE-A25: buscar filtra al tipear; sin coincidencias, aviso y «Limpiar búsqueda».
test('buscar filtra la Home y sin coincidencias ofrece limpiar', async ({ page }) => {
  await registerNewUser(page);
  await expect(exerciseRows(page)).toHaveCount(11);
  const search = page.getByRole('searchbox', { name: 'Buscar ejercicio' });

  await search.fill('sq');
  await expect(exerciseRows(page)).toHaveCount(2);
  expect(await rowNames(page)).toEqual(['Back SQ', 'Front SQ']);

  await search.fill('PRESS');
  await expect(exerciseRows(page)).toHaveCount(3);

  await search.fill('zzz');
  await expect(exerciseRows(page)).toHaveCount(0);
  await expect(page.getByText('No hay ejercicios que coincidan con «zzz».')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Nuevo ejercicio' })).toBeVisible();
  await page.getByRole('button', { name: 'Limpiar búsqueda' }).click();
  await expect(search).toHaveValue('');
  await expect(exerciseRows(page)).toHaveCount(11);
});

// EJE-A24: «Carga» ordena por RM de mayor a menor, los sin marca al final; se recuerda.
test('ordenar por carga y que el orden se recuerde al volver', async ({ page }) => {
  await registerNewUser(page);
  await registerRm(page, 'Back SQ', 100);
  await registerRm(page, 'DL', 140);

  await page.getByRole('button', { name: 'Ordenar: Nombre' }).click();
  const menu = page.getByRole('dialog', { name: 'Ordenar por' });
  await menu.getByRole('button', { name: 'Carga' }).click();
  await expect(menu).toBeHidden();
  await expect(page.getByRole('button', { name: 'Ordenar: Carga' })).toBeVisible();
  expect((await rowNames(page)).slice(0, 3)).toEqual(['DL', 'Back SQ', 'Clean']);

  await page.reload();
  await expect(page.getByRole('button', { name: 'Ordenar: Carga' })).toBeVisible();
  await expect(exerciseRows(page).first()).toContainText('DL');
});

// EJE-A5: en la lista se distingue lo que cargó el atleta de lo que cargó la profe.
test('cada fila dice si el ejercicio es del box o propio', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await registerNewUser(page);
  await page.getByRole('link', { name: 'Nuevo ejercicio' }).click();
  const name = 'Sentadilla búlgara con mancuernas';
  await page.getByLabel('Nombre').fill(name);
  await page.getByLabel('RM (kg)').fill('40');
  await page.getByRole('button', { name: 'Guardar ejercicio' }).click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  await page.getByRole('link', { name: 'Volver a Ejercicios' }).click();

  await expect(exerciseRows(page)).toHaveCount(12);
  const tag = page.getByText('Propio', { exact: true });
  await expect(tag).toHaveCount(1);
  await expect(exerciseRows(page).filter({ has: tag })).toContainText(name);
  await expect(exerciseRows(page).getByText('Box', { exact: true })).toHaveCount(11);
  await expectNoHorizontalScroll(page);
});
