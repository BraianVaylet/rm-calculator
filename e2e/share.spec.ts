import { expect, test } from './fixtures';
import { expectNoHorizontalScroll, registerNewUser, signInAsAdmin } from './helpers';

const APP_URL = 'https://rm-calculator-bv.web.app';

// USO-A20..A22: el profe comparte la app desde un teléfono chico. Se corre contra 127.0.0.1:
// el QR y el mensaje llevan igual la dirección pública. Sin señal queda el QR, y no se ofrece
// un mensaje al que le podría faltar el código (ACC-A14).
test('el profe comparte la app, con un QR que se puede escanear también sin señal', async ({
  page,
  context,
  request,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await signInAsAdmin(page, request);
  await page.getByRole('link', { name: 'Tu cuenta' }).click();
  await expect(page.getByRole('button', { name: 'Compartir la app' })).toBeVisible();
  await page.getByRole('button', { name: 'Compartir la app' }).click();

  const dialog = page.getByRole('dialog', { name: 'Compartir la app' });
  const qr = dialog.getByRole('img', { name: 'Código QR de la app' });
  const box = await qr.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(240);
  expect(box?.height).toBe(box?.width);
  await expectNoHorizontalScroll(page);

  const link = dialog.getByRole('link', { name: 'Enviar por WhatsApp' });
  expect((await link.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  const href = new URL((await link.getAttribute('href')) ?? '');
  expect(href.host).toBe('wa.me');
  expect(href.searchParams.get('text')).toContain(APP_URL);

  await dialog.getByRole('button', { name: 'Cerrar' }).click();
  await context.setOffline(true);
  await page.getByRole('button', { name: 'Compartir la app' }).click();
  await expect(dialog.getByRole('alert')).toContainText('No pudimos leer el código de acceso.', {
    timeout: 20_000,
  });
  await expect(qr).toBeVisible();
  await expect(link).toHaveCount(0);
});

test('un atleta no ve «Compartir la app»', async ({ page }) => {
  await registerNewUser(page);
  await page.getByRole('link', { name: 'Tu cuenta' }).click();
  await expect(page.getByRole('button', { name: 'Cerrar sesión' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Compartir la app' })).toHaveCount(0);
});

// USO-A19: lo que lee quien arma la vista previa es el HTML, sin correr JavaScript.
test('el HTML trae la vista previa y la imagen se puede bajar', async ({ request }) => {
  const html = await (await request.get('/exercises/abc')).text();
  expect(html).toContain('<meta property="og:title" content="RM DN\'T-QT." />');
  const image = html.match(/property="og:image" content="([^"]+)"/)?.[1] ?? '';
  expect(image).toBe(`${APP_URL}/share.png`);
  const file = await request.get('/share.png');
  expect(file.headers()['content-type']).toBe('image/png');
});
