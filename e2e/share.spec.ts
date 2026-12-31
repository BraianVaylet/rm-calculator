import { expect, test } from './fixtures';
import { expectNoHorizontalScroll, registerNewUser, signInAsAdmin } from './helpers';

const APP_URL = 'https://rmdontquit.site';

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

// COM-A1..A3: el atleta pasa por el aviso, y sin señal comparte igual porque no lee el código.
test('un atleta comparte la app después del aviso, sin el código y sin señal', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await registerNewUser(page);
  await page.getByRole('link', { name: 'Tu cuenta' }).click();
  await expect(page.getByRole('button', { name: 'Compartir la app' })).toBeVisible();
  await context.setOffline(true);
  await page.getByRole('button', { name: 'Compartir la app' }).click();

  const notice = page.getByRole('dialog', { name: "Solo para la gente de Don't Quit" });
  await expect(notice.getByRole('button', { name: 'Cancelar' })).toBeFocused();
  await expectNoHorizontalScroll(page);
  await notice.getByRole('button', { name: 'Aceptar' }).click();

  const dialog = page.getByRole('dialog', { name: 'Compartir la app' });
  await expect(dialog.getByRole('img', { name: 'Código QR de la app' })).toBeVisible();
  await expect(notice).toBeHidden();
  const href = await dialog.getByRole('link', { name: 'Enviar por WhatsApp' }).getAttribute('href');
  const text = new URL(href ?? '').searchParams.get('text');
  expect(text).toContain(APP_URL);
  expect(text).toContain('Pedile el código de acceso a la profe.');

  await dialog.getByRole('button', { name: 'Cerrar' }).click();
  await expect(page.getByRole('button', { name: 'Compartir la app' })).toBeFocused();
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
