import { expect, test } from './fixtures';
import { expectNoHorizontalScroll, registerNewUser, registerRm, signInAsAdmin } from './helpers';

// LEC-A2, LEC-A4: el profe ve quién levanta cuánto en un ejercicio, desde un teléfono chico.
test('el profe ve las marcas de un ejercicio de todos sus atletas', async ({
  page,
  openDevice,
  request,
}) => {
  const strong = `Fuerte ${crypto.randomUUID().slice(0, 8)}`;
  const light = `Liviano ${crypto.randomUUID().slice(0, 8)}`;
  for (const [alias, kg] of [
    [strong, 212.5],
    [light, 40],
  ] as const) {
    const athlete = await openDevice();
    await registerNewUser(athlete, alias);
    await registerRm(athlete, 'Back SQ', kg);
  }

  await page.setViewportSize({ width: 320, height: 568 });
  await signInAsAdmin(page, request);
  await page.getByRole('link', { name: 'Estadísticas' }).click();
  await page.getByText('Atletas', { exact: true }).click();
  await page.getByText('Por ejercicio', { exact: true }).click();
  await page
    .getByRole('list', { name: 'Ejercicios' })
    .getByRole('link', { name: /Back SQ/ })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: 'Back SQ' })).toBeVisible();

  const marks = page.getByRole('list', { name: 'Marcas' }).getByRole('listitem');
  await expect(marks.filter({ hasText: strong })).toContainText('212,5');
  await expect(marks.filter({ hasText: light })).toContainText('40');
  // De mayor a menor: puede haber marcas de otros tests en el medio.
  const order = await marks.allTextContents();
  const at = (alias: string) => order.findIndex((text) => text.includes(alias));
  expect(at(strong)).toBeLessThan(at(light));
  await expectNoHorizontalScroll(page);
});
