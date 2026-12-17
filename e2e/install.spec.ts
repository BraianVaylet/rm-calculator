import { expect, test } from './fixtures';
import { registerNewUser } from './helpers';

// APA-A12 enmendado por la spec 013 (FE-25), con UA de iPhone (proyecto iphone, Chromium):
// sin prompt nativo, «Instalar» lleva a los pasos de APA-A8. En Chromium headless no hay
// `beforeinstallprompt`: ahí lo cubren los tests de componente con un prompt simulado.
test.use({ silenceInstallPrompt: false });

const offer = (page: import('@playwright/test').Page) =>
  page.getByRole('dialog', { name: 'Instalá la app' });

test('en iPhone: «Instalar» muestra los pasos y el aviso vuelve en el siguiente ingreso (INS-A2, INS-A5)', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'iphone', 'solo con UA de iPhone');
  await registerNewUser(page);
  await expect(offer(page)).toBeVisible();
  await offer(page).getByRole('button', { name: 'Instalar' }).click();
  const steps = page.getByRole('dialog', { name: 'Instalar en tu iPhone' });
  await expect(steps.getByRole('listitem')).toHaveCount(3);
  await steps.getByRole('button', { name: 'Listo' }).click();
  await expect(steps).toBeHidden();
  await page.reload();
  await expect(offer(page)).toBeVisible();
});

test('en iPhone: con «No volver a preguntar» no vuelve en el siguiente ingreso (INS-A3, INS-A7)', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'iphone', 'solo con UA de iPhone');
  await registerNewUser(page);
  // Se toca la fila, como el usuario: el input real es invisible (bv-check) y la caja lo tapa.
  await offer(page).getByText('No volver a preguntar').click();
  await expect(offer(page).getByRole('checkbox', { name: 'No volver a preguntar' })).toBeChecked();
  await offer(page).getByRole('button', { name: 'Cancelar' }).click();
  await expect(offer(page)).toBeHidden();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Tus ejercicios' })).toBeVisible();
  await expect(offer(page)).toHaveCount(0);
});
