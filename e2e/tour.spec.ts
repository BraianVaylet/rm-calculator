import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { exerciseRows, expectNoHorizontalScroll, registerNewUser, registerRm } from './helpers';

// COM-A13..A17. jsdom no mide: el lugar de cada globo y la cruz solo se comprueban acá.

const VIEWPORTS = [
  { width: 320, height: 568 },
  { width: 360, height: 640 },
];

const infoButton = (page: Page) => page.getByRole('button', { name: 'Cómo funciona esta página' });
const tour = (page: Page) => page.locator('.bv-tour');

/** En cada paso: el globo entero adentro y la parte que explica a la vista. */
function measureStep(page: Page) {
  return page.evaluate(() => {
    const rect = (selector: string) => {
      const box = document.querySelector(selector)?.getBoundingClientRect();
      if (!box) throw new Error(`No está ${selector}`);
      return box;
    };
    const bubble = rect('.bv-tour__bubble');
    const hole = rect('.bv-tour__hole');
    return {
      inside:
        bubble.left >= 0 &&
        bubble.top >= 0 &&
        bubble.right <= window.innerWidth &&
        bubble.bottom <= window.innerHeight,
      partVisible: hole.bottom > 0 && hole.top < window.innerHeight,
    };
  });
}

for (const viewport of VIEWPORTS) {
  test(`el tutorial entra entero en ${viewport.width}×${viewport.height} y devuelve la página`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await registerNewUser(page);
    await registerRm(page, 'Back SQ', 100);
    await exerciseRows(page).filter({ hasText: 'Back SQ' }).click();
    await expect(page.getByRole('img', { name: /de 100 kg/ })).toBeVisible();

    const info = infoButton(page);
    const infoBox = await info.boundingBox();
    await info.tap();

    // La cruz ocupa el lugar del ícono.
    const close = page.getByRole('button', { name: 'Cerrar tutorial' });
    await expect(tour(page)).toBeVisible();
    expect(await close.boundingBox()).toEqual(infoBox);

    // Un toque en cualquier parte pasa al siguiente, hasta el último, que cierra.
    const count = tour(page).locator('.bv-tour__count');
    const total = Number((await count.innerText()).split(' de ')[1]);
    expect(total).toBeGreaterThanOrEqual(8);
    for (let step = 1; step <= total; step++) {
      await expect(count).toHaveText(`${step} de ${total}`);
      const title = await tour(page).locator('.bv-tour__title').innerText();
      expect(await measureStep(page), title).toEqual({ inside: true, partVisible: true });
      await expectNoHorizontalScroll(page);
      await page.touchscreen.tap(viewport.width / 2, viewport.height - 4);
    }

    await expect(tour(page)).toHaveCount(0);
    await expect(info).toBeFocused();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });
}

// WCAG 1.4.4: el texto se puede agrandar al doble sin perder los botones.
test('con el texto al doble, el globo entra y «Siguiente» queda a la vista', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await registerNewUser(page);
  await registerRm(page, 'Back SQ', 100);
  await exerciseRows(page).filter({ hasText: 'Back SQ' }).click();
  // Los tokens van en px: se duplican los del globo, como hace el ajuste de texto de Android.
  await page.addStyleTag({
    content: `
      .bv-tour__title { font-size: 36px }
      .bv-tour__text { font-size: 30px }
      .bv-tour__count { font-size: 26px }
      .bv-tour__foot .bv-button { font-size: 30px }
    `,
  });
  await infoButton(page).tap();
  const count = tour(page).locator('.bv-tour__count');
  const total = Number((await count.innerText()).split(' de ')[1]);
  for (let step = 1; step <= total; step++) {
    await expect(count).toHaveText(`${step} de ${total}`);
    const next = tour(page).getByRole('button', { name: step === total ? 'Listo' : 'Siguiente' });
    await expect(next).toBeInViewport({ ratio: 1 });
    expect((await measureStep(page)).inside).toBe(true);
    await next.tap();
  }
  await expect(tour(page)).toHaveCount(0);
});

test('la cruz y Escape cierran el tutorial sin terminarlo', async ({ page }) => {
  await registerNewUser(page);
  await registerRm(page, 'Back SQ', 100);
  await exerciseRows(page).filter({ hasText: 'Back SQ' }).click();
  await infoButton(page).tap();
  await tour(page).getByRole('button', { name: 'Siguiente' }).tap();
  await page.getByRole('button', { name: 'Cerrar tutorial' }).tap();
  await expect(tour(page)).toHaveCount(0);
  await expect(infoButton(page)).toBeFocused();

  await infoButton(page).tap();
  await expect(tour(page).locator('.bv-tour__count')).toHaveText(/^1 de /);
  await page.keyboard.press('Escape');
  await expect(tour(page)).toHaveCount(0);
  await expect(infoButton(page)).toBeFocused();
});
