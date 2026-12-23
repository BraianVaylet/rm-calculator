import { expect, test } from './fixtures';
import { exerciseRows, expectNoHorizontalScroll, registerNewUser, registerRm } from './helpers';

// USO-A4: el requisito duro. Se abre el ejercicio y ya se ven el dial y los seis porcentajes.
test('a 360×640 el dial y los seis porcentajes entran enteros sin desplazarse', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await registerNewUser(page);
  await registerRm(page, 'Back SQ', 117.5);
  await exerciseRows(page).filter({ hasText: 'Back SQ' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Back SQ' })).toBeVisible();

  const chips = page.locator('.bv-pct');
  await expect(chips).toHaveCount(6);
  await expect(page.locator('.bv-dial')).toBeInViewport({ ratio: 1 });
  for (const chip of await chips.all()) await expect(chip).toBeInViewport({ ratio: 1 });
  // La barra fija tampoco los tapa.
  const last = await chips.last().boundingBox();
  const bar = await page.getByRole('button', { name: 'Registrar nuevo RM' }).boundingBox();
  expect((last?.y ?? 0) + (last?.height ?? 0)).toBeLessThan(bar?.y ?? 0);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

// USO-A5: 95 % de 117,5 = 111,5 kg, cinco cifras.
test('a 320 px el peso del chip entra en una línea', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await registerNewUser(page);
  await registerRm(page, 'Back SQ', 117.5);
  await exerciseRows(page).filter({ hasText: 'Back SQ' }).click();

  const weight = page.getByRole('button', { name: /^95 %/ }).locator('.bv-pct__kg');
  await expect(weight).toHaveText('111,5 kg');
  const fits = await weight.evaluate((node) => {
    const chip = node.parentElement as HTMLElement;
    const lineHeight = Number.parseFloat(getComputedStyle(node).lineHeight);
    return (
      node.getBoundingClientRect().height < lineHeight * 1.5 && chip.scrollWidth <= chip.clientWidth
    );
  });
  expect(fits).toBe(true);
  await expectNoHorizontalScroll(page);
});
