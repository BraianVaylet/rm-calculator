import { expect, test } from './fixtures';
import { exerciseRows } from './helpers';

// INF-5 DoD: Google funciona bajo la CSP de producción. El popup es el del emulador de
// Auth (cuenta generada, sin Google real); la app corre con las cabeceras de firebase.json.
test('login con Google por popup bajo la CSP: entra y ve sus 11 ejercicios', async ({ page }) => {
  await page.goto('/login');
  const popupPromise = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Continuar con Google' }).click();
  const popup = await popupPromise;

  await popup.waitForLoadState('load');
  // El widget del emulador engancha sus handlers después de pintar: reintentar el clic
  // hasta que aparezca el formulario.
  const autoGenerate = popup.getByRole('button', { name: /Auto-generate user information/i });
  await expect(async () => {
    await popup.getByRole('button', { name: /Add new account/i }).click({ timeout: 2_000 });
    await expect(autoGenerate).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 20_000 });
  await autoGenerate.click();
  await popup.getByRole('button', { name: /Sign in with Google\.com/i }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Tus ejercicios' })).toBeVisible();
  await expect(exerciseRows(page)).toHaveCount(11);
});
