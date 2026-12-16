import { expect, test } from './fixtures';
import { exerciseRows, registerNewUser } from './helpers';

// EST-A1, EST-A3, EST-A4, EST-A5: la sección arranca cerrada y se abre; el estimado
// precarga el registro con el comentario y, guardado, pasa a ser el RM vigente.
test('estimar el RM y guardarlo como RM', async ({ page }) => {
  await registerNewUser(page);
  await exerciseRows(page).filter({ hasText: 'Snatch' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Snatch' })).toBeVisible();

  const toggle = page.getByRole('button', { name: 'Estimación de RM' });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await page.getByLabel('Peso levantado (kg)').fill('100');
  await page.getByLabel('Repeticiones').fill('5');
  // EST-A6: 100 kg × 5 = 112,51.
  await expect(page.locator('output.bv-estimate__value')).toHaveText('112,51 kg');

  await page.getByRole('button', { name: 'Guardar como RM' }).click();
  await expect(page.getByLabel('RM (kg)')).toHaveValue('112,51');
  await expect(page.getByLabel('Comentario (opcional)')).toHaveValue(
    'Estimado con 100 kg × 5 reps',
  );
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();

  await expect(page.getByRole('img', { name: /de 112,51 kg/ })).toBeVisible();
  await expect(page.locator('.bv-hrow__comment')).toHaveText('Estimado con 100 kg × 5 reps');
  // Con RM vigente, la sección queda cerrada.
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
});
