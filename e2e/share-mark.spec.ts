import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { exerciseRows, expectNoHorizontalScroll, registerNewUser, registerRm } from './helpers';

// Spec 019. El menú del sistema no se puede abrir en un test: se reemplaza por uno que guarda lo
// que recibe. Que Instagram y Facebook aparezcan y reciban la imagen es REL-6.

type Received = { keys: string[]; name: string; width: number; height: number; corner: number[] };
type SharingWindow = Window & { received?: Received };

const TEXT =
  '¡Nuevo RM! 102,5 kg en Back SQ, 2,5 kg más que mi mejor marca. Gracias @dontquit.bahiablanca #DontQuit #NuevoRM #CrossFit';

async function stubShareMenu(page: Page) {
  await page.addInitScript(() => {
    navigator.canShare = () => true;
    navigator.share = async (data = {}) => {
      const file = data.files?.[0] as File;
      const bitmap = await createImageBitmap(file);
      const { width, height } = bitmap;
      const ctx = new OffscreenCanvas(width, height).getContext('2d');
      ctx?.drawImage(bitmap, 0, 0);
      (window as SharingWindow).received = {
        keys: Object.keys(data),
        name: file.name,
        width,
        height,
        corner: [...(ctx?.getImageData(0, 0, 1, 1).data ?? [])],
      };
    };
  });
}

/** Un registro nuevo desde la página del ejercicio. */
async function saveRm(page: Page, kg: string) {
  await page.getByRole('button', { name: 'Registrar nuevo RM' }).tap();
  await page.getByLabel('RM (kg)').fill(kg);
  await page.getByRole('button', { name: 'Guardar', exact: true }).tap();
}

// COM-A5..A9, A12: de guardar un récord a tener la imagen en el menú, sin señal.
test('un RM nuevo se comparte con su imagen y el texto copiado, sin señal', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await stubShareMenu(page);
  await page.setViewportSize({ width: 320, height: 568 });
  await registerNewUser(page);
  await registerRm(page, 'Back SQ', 100);
  await exerciseRows(page).filter({ hasText: 'Back SQ' }).click();
  await expect(page.getByRole('img', { name: /de 100 kg/ })).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready);

  await context.setOffline(true);
  await saveRm(page, '102,5');
  await expect(page.getByText('¿Compartís tu nuevo RM?')).toBeVisible();
  await expectNoHorizontalScroll(page);
  await page.getByRole('button', { name: 'Compartir', exact: true }).tap();

  const dialog = page.getByRole('dialog', { name: 'Compartir tu RM' });
  await expect(dialog.getByRole('img', { name: 'Nuevo RM: Back SQ, 102,5 kg' })).toBeVisible();
  await expect(dialog.getByText(TEXT)).toBeVisible();
  await expectNoHorizontalScroll(page);
  const share = dialog.getByRole('button', { name: 'Compartir', exact: true });
  await expect(share).toBeInViewport({ ratio: 1 });
  await expect(share).not.toHaveAttribute('aria-disabled', 'true');
  await share.tap();

  await expect
    .poll(() => page.evaluate(() => (window as SharingWindow).received))
    .toEqual({
      keys: ['files'],
      name: 'rm-back-sq.png',
      width: 1080,
      height: 1920,
      // El `base` del tema oscuro, con la app en el claro.
      corner: [10, 10, 10, 255],
    });
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(TEXT);
});

// COM-A4, A10: en cualquier momento, y donde no hay menú que reciba imágenes se descarga.
test('la marca vigente se comparte cuando se quiera, y sin menú se descarga', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.canShare = () => false;
  });
  await registerNewUser(page);
  await registerRm(page, 'Back SQ', 100);
  await exerciseRows(page).filter({ hasText: 'Back SQ' }).click();
  const share = page.getByRole('button', { name: 'Compartir tu RM' });
  const box = await share.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(44);
  expect(box?.height).toBeGreaterThanOrEqual(44);
  await share.tap();

  const dialog = page.getByRole('dialog', { name: 'Compartir tu RM' });
  await expect(dialog.getByText(/^Mi RM de Back SQ: 100 kg, y voy por más\./)).toBeVisible();
  const button = dialog.getByRole('button', { name: 'Descargar' });
  await expect(button).not.toHaveAttribute('aria-disabled', 'true');
  const downloading = page.waitForEvent('download');
  await button.tap();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe('rm-back-sq.png');
  // Ancho y alto en la cabecera del PNG.
  const png = await readFile(await download.path());
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 1920]);

  await dialog.getByRole('button', { name: 'Cerrar' }).tap();
  await expect(share).toBeFocused();
});
