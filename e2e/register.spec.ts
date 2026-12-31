import { expect, test } from './fixtures';
import { exerciseRows, registerNewUser, registerRm } from './helpers';

// USO-A6: el registro queda a mano desde cualquier punto y no tapa el final de la pantalla.
test('el botón de registro está siempre a la vista y no tapa el final', async ({ page }) => {
  await registerNewUser(page);
  await registerRm(page, 'Back SQ', 100);
  await exerciseRows(page).filter({ hasText: 'Back SQ' }).click();
  const button = page.getByRole('button', { name: 'Registrar nuevo RM' });
  await page.getByRole('button', { name: 'Historial' }).tap();

  for (const width of [320, 360]) {
    await page.setViewportSize({ width, height: 640 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(button).toBeInViewport({ ratio: 1 });
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(button).toBeInViewport({ ratio: 1 });
    // La última fila del historial termina arriba del botón.
    const top = (await button.boundingBox())?.y ?? 0;
    const last = await page.locator('.bv-hrow').last().boundingBox();
    expect((last?.y ?? 0) + (last?.height ?? 0)).toBeLessThanOrEqual(top);
  }
});

// USO-A7, A9 (sin señal también): el aviso compara con la marca anterior. El de una marca más
// baja se va solo; el de un récord espera la respuesta (COM-A5).
test('al guardar sin red avisa la diferencia con la marca anterior', async ({ page, context }) => {
  await registerNewUser(page);
  await registerRm(page, 'Back SQ', 100);
  await exerciseRows(page).filter({ hasText: 'Back SQ' }).click();
  await expect(page.getByRole('img', { name: /de 100 kg/ })).toBeVisible();

  await context.setOffline(true);
  await page.getByRole('button', { name: 'Registrar nuevo RM' }).tap();
  await page.getByLabel('RM (kg)').fill('102,5');
  await page.getByRole('button', { name: 'Guardar', exact: true }).tap();
  const notice = page.getByText(/^Guardado: \+2,5\skg contra tu marca anterior\.$/);
  await expect(notice).toBeVisible();
  await expect(page.locator('.bv-hrow__change').first()).toHaveText(/^\+2,5\skg$/);
  await page.getByRole('button', { name: 'Ahora no' }).tap();
  await expect(notice).toBeHidden();

  await page.getByRole('button', { name: 'Registrar nuevo RM' }).tap();
  await page.getByLabel('RM (kg)').fill('90');
  await page.getByRole('button', { name: 'Guardar', exact: true }).tap();
  const lower = page.getByText(/^Guardado: −12,5\skg contra tu marca anterior\.$/);
  await expect(lower).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ahora no' })).toHaveCount(0);
  await expect(lower).toBeHidden({ timeout: 10_000 });
});

// USO-A10: lo que tiene marca va primero y el resto bajo «Sin marca».
test('el inicio muestra primero los ejercicios con marca', async ({ page }) => {
  await registerNewUser(page);
  await expect(exerciseRows(page)).toHaveCount(11);
  await expect(page.getByRole('heading', { name: 'Sin marca' })).toHaveCount(0);
  // USO-A11: el catálogo ya estaba cuando se creó la cuenta.
  await expect(page.getByText('Nuevo', { exact: true })).toHaveCount(0);

  await registerRm(page, 'Front SQ', 80);
  await expect(exerciseRows(page).first()).toContainText('Front SQ');
  await expect(page.getByRole('region', { name: 'Sin marca' }).getByRole('listitem')).toHaveCount(
    10,
  );
});
