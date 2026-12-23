import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { exerciseRows, expectNoHorizontalScroll, registerNewUser, registerRm } from './helpers';

const boxLogo = (page: Page) => page.getByRole('img', { name: "Don't Quit" });

// APA-A14: jsdom no mide ni pide imágenes, así que la posición y el archivo se miran acá.
test('el logo del box va al pie, con y sin sesión, y la barra fija no lo tapa', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 640 });
  const image = page.waitForResponse((response) => response.url().includes('dont-quit'));
  await page.goto('/login');
  expect((await image).ok()).toBe(true);
  await expect(boxLogo(page)).toHaveCount(1);

  await registerNewUser(page);
  await registerRm(page, 'Back SQ', 100);
  await page.goto('/');
  await exerciseRows(page).filter({ hasText: 'Back SQ' }).click();
  const register = page.getByRole('button', { name: 'Registrar nuevo RM' });
  await expect(register).toBeVisible();
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight }));
  await expect(boxLogo(page)).toBeInViewport({ ratio: 1 });
  const logo = await boxLogo(page).boundingBox();
  const bar = await register.boundingBox();
  expect((logo?.y ?? 0) + (logo?.height ?? 0)).toBeLessThanOrEqual(bar?.y ?? 0);
});

// CTA-A13..A15: el aviso, los links del box y la ayuda, en un teléfono chico.
test('«Tu cuenta» muestra el aviso del box y cómo comunicarse', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await registerNewUser(page);
  await page.goto('/cuenta');
  const box = page.getByRole('region', { name: "Don't Quit" });
  await expect(box.getByRole('heading', { name: 'Aplicación de uso exclusivo' })).toBeVisible();
  await expect(box.getByRole('link', { name: 'Instagram' })).toHaveAttribute('target', '_blank');
  await expect(box.getByRole('link', { name: "Don't Quit Program" })).toHaveAttribute(
    'href',
    'https://dontquitprogram.com/',
  );
  const help = page.getByRole('region', { name: 'Ayuda' });
  // Sin salir a internet: alcanza con la dirección que se pide abrir.
  await page.context().route('https://wa.me/**', (route) => route.fulfill({ body: 'chat' }));
  const chat = page.waitForEvent('popup');
  await help.getByRole('button', { name: 'WhatsApp' }).click();
  await expect(await chat).toHaveURL(/^https:\/\/wa\.me\/5491100000000\?text=/);
  expect(await page.content()).not.toContain('5491100000000');
  await expect(boxLogo(page)).toHaveCount(1);
  await expectNoHorizontalScroll(page);
});
