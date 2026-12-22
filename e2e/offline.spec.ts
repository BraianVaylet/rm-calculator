import { expect, test } from './fixtures';
import { countEntriesWithComment, exerciseRows, registerNewUser } from './helpers';

test('modo avión: el registro se ve al instante, sincroniza al volver y la app abre sin red', async ({
  page,
  context,
  request,
}) => {
  // Hay otra región de estado en la pantalla: el aviso «Guardado» (USO-A7).
  const syncStatus = page.locator('.bv-sync-region');
  await registerNewUser(page);
  await exerciseRows(page).filter({ hasText: 'Back SQ' }).click();
  // v2: el catálogo llega sin marcas; el primer RM se carga con señal.
  await page.getByLabel('RM (kg)').fill('20');
  await page.getByRole('button', { name: 'Guardar', exact: true }).tap();
  await expect(page.getByRole('img', { name: /de 20 kg/ })).toBeVisible();
  await expect(syncStatus).toHaveText('', { timeout: 20_000 });
  // El service worker de FE-8 tiene que controlar la página antes de cortar la red.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });

  await context.setOffline(true);
  const comment = `e2e-${crypto.randomUUID()}`;
  await page.getByRole('button', { name: 'Registrar nuevo RM' }).tap();
  await page.getByLabel('RM (kg)').fill('100');
  await page.getByLabel('Comentario (opcional)').fill(comment);
  await page.getByRole('button', { name: 'Guardar', exact: true }).tap();

  // OFF-A2 y A4: el formulario se cierra y la pantalla refleja el cambio sin esperar al
  // servidor, con el aviso. El snapshot local solo no alcanza: si el guardado esperara la
  // confirmación, el dial cambiaría igual pero el formulario quedaría colgado.
  await expect(page.getByRole('button', { name: 'Registrar nuevo RM' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Guardar', exact: true })).toHaveCount(0);
  await expect(page.getByRole('img', { name: /de 100 kg/ })).toBeVisible();
  await expect(syncStatus).toHaveText('Cambios sin sincronizar');
  expect(await countEntriesWithComment(request, comment)).toBe(0);

  // OFF-A3: al volver la señal se sincroniza solo y el aviso se va.
  await context.setOffline(false);
  await expect(syncStatus).toHaveText('', { timeout: 20_000 });
  await expect.poll(() => countEntriesWithComment(request, comment)).toBe(1);

  // OFF-A8, A1 y A9 (recarga): sin red, la app abre desde el precache con los datos guardados.
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Back SQ' })).toBeVisible();
  await expect(page.getByRole('img', { name: /de 100 kg/ })).toBeVisible();
});
