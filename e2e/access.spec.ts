import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import {
  exerciseRows,
  expectNoHorizontalScroll,
  registerNewUser,
  registerRm,
  signIn,
  signInAsAdmin,
  unpublishAccessCode,
} from './helpers';

// Spec 016. Corre solo y al final, en el proyecto `access-code`: con un código publicado,
// ninguna cuenta nueva entra sin cargarlo, así que rompería a los demás specs.
test.afterEach(async ({ request }) => {
  await unpublishAccessCode(request);
});

/** Publica el código propuesto desde `/cuenta/codigo` y lo devuelve. */
async function publish(page: Page, button: string, message = ''): Promise<string> {
  await page.getByRole('button', { name: button }).click();
  const dialog = page.getByRole('dialog', { name: button });
  const code = await dialog.getByLabel('Código').inputValue();
  await dialog.getByLabel('Comentario (opcional)').fill(message);
  await dialog.getByRole('button', { name: 'Publicar' }).click();
  await expect(page.getByRole('region', { name: 'Código vigente' })).toContainText(code);
  return code;
}

test('el código de acceso: sin cargar, cargado y vencido', async ({
  page,
  openDevice,
  request,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const alias = `Atleta ${crypto.randomUUID().slice(0, 8)}`;
  const account = await registerNewUser(page, alias);
  await registerRm(page, 'Back SQ', 100);
  const exercise =
    (await exerciseRows(page).filter({ hasText: 'Back SQ' }).getAttribute('href')) ?? '';
  const codeTitle = page.getByRole('heading', { level: 1, name: 'Código de acceso' });
  const field = page.getByLabel('Código');
  const enter = page.getByRole('button', { name: 'Entrar' });

  const coach = await openDevice();
  await signInAsAdmin(coach, request);
  await coach.goto('/cuenta');
  await coach.getByRole('link', { name: 'Código de acceso' }).click();
  const code = await publish(coach, 'Publicar un código', 'Código de enero');

  // ACC-A2, A3: reemplaza a la pantalla que se iba a abrir, con el comentario del profe.
  await page.goto(exercise);
  await expect(codeTitle).toBeVisible();
  await expect(page.getByText('Código de enero')).toBeVisible();
  await expectNoHorizontalScroll(page);

  // ACC-A4: uno incorrecto lo dice; el vigente vale en minúsculas y con espacios.
  await field.fill('NOESESTE');
  await enter.click();
  await expect(
    page.getByText('El código no es correcto. Pedile el actual a tu profe.'),
  ).toBeVisible();
  await field.fill(` ${code.toLowerCase()} `);
  await enter.click();
  await expect(page.getByRole('heading', { level: 1, name: 'Back SQ' })).toBeVisible();
  await expect(page.getByRole('img', { name: /de 100 kg/ })).toBeVisible();
  expect(new URL(page.url()).pathname).toBe(exercise);

  // ACC-A5: vale también en otro dispositivo de la misma cuenta.
  await signIn(await openDevice(), account);

  // ACC-A12: el profe ve quién lo cargó.
  await coach.getByRole('button', { name: 'Ver quién lo cargó' }).click();
  await expect(coach.getByRole('list', { name: 'Con el código' })).toContainText(alias);

  // ACC-A14: el código va en el mensaje y nunca en la dirección.
  await coach.goto('/cuenta');
  await coach.getByRole('button', { name: 'Compartir la app' }).click();
  const share = coach.getByRole('dialog', { name: 'Compartir la app' });
  await expect(share).toContainText(code);
  const href = await share.getByRole('link', { name: 'Enviar por WhatsApp' }).getAttribute('href');
  const [invitation, last] = (new URL(href ?? '').searchParams.get('text') ?? '').split('\n');
  expect(invitation).not.toContain(code);
  expect(last).toBe(`Código de acceso: ${code}`);

  // ACC-A7: uno nuevo vence al anterior, y con él vuelven las mismas marcas.
  await coach.goto('/cuenta/codigo');
  const next = await publish(coach, 'Publicar un código nuevo');
  await page.goto('/');
  await expect(codeTitle).toBeVisible();
  await field.fill(code);
  await enter.click();
  await expect(
    page.getByText('El código no es correcto. Pedile el actual a tu profe.'),
  ).toBeVisible();
  await field.fill(next);
  await enter.click();
  await expect(exerciseRows(page).filter({ hasText: 'Back SQ' })).toContainText('100');
});

// ACC-A6: a quien ya lo cargó, la falta de señal no lo deja afuera.
test('con el código cargado se entra sin señal', async ({ page, openDevice, context, request }) => {
  const coach = await openDevice();
  await signInAsAdmin(coach, request);
  await coach.goto('/cuenta/codigo');
  const code = await publish(coach, 'Publicar un código');

  // Una cuenta nueva ve el código en lugar del inicio.
  await page.goto('/register');
  await page.locator('input[name=alias]').fill('Nueva');
  await page.locator('input[name=email]').fill(`e2e-${crypto.randomUUID()}@example.test`);
  const password = crypto.randomUUID();
  await page.locator('input[name=password]').fill(password);
  await page.locator('input[name=confirm]').fill(password);
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await page.getByLabel('Código').fill(code);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(exerciseRows(page)).not.toHaveCount(0);

  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Tus ejercicios' })).toBeVisible();
  await expect(exerciseRows(page)).not.toHaveCount(0);
  await context.setOffline(false);
});
