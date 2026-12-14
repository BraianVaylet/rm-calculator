import { expect, test } from './fixtures';
import { exerciseRows, expectNoHorizontalScroll, registerNewUser, tapCounter } from './helpers';

test('registro, Home con los 11 del catálogo sin RM, primer RM y la carga del 85 % en ≤ 3 toques', async ({
  page,
}) => {
  await registerNewUser(page);
  // v2 (DATA-11): la cuenta nueva ve el catálogo del profe, todavía sin marcas.
  await expect(exerciseRows(page)).toHaveCount(11);
  await expect(exerciseRows(page).filter({ hasText: 'Sin RM' })).toHaveCount(11);

  await exerciseRows(page).filter({ hasText: 'Back SQ' }).click();
  await page.getByRole('button', { name: 'Registrar RM' }).click();
  await page.getByLabel('RM (kg)').fill('100');
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect(page.getByRole('img', { name: /de 100 kg/ })).toBeVisible();
  await page.getByRole('link', { name: 'Ejercicios' }).click();

  // El criterio de 000 se mide desde la Home, con el RM ya cargado.
  const taps = tapCounter();
  await taps.tap(exerciseRows(page).filter({ hasText: 'Back SQ' }));
  await expect(page.getByRole('heading', { level: 1, name: 'Back SQ' })).toBeVisible();
  await taps.tap(page.getByRole('button', { name: /^85 %/ }));

  // 85 % de 100 kg = 85 kg, ya múltiplo de 0,5 (Aproximado por defecto).
  await expect(page.getByRole('img', { name: /^85 % de 100 kg: 85 kg/ })).toBeVisible();
  expect(taps.count).toBeLessThanOrEqual(3);
});

// FUN-A1
test('sin scroll horizontal a 320 y 360 px', async ({ page }) => {
  for (const width of [320, 360]) {
    await page.setViewportSize({ width, height: 640 });
    for (const path of ['/login', '/register', '/recover']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoHorizontalScroll(page);
    }
  }

  await registerNewUser(page);
  for (const width of [320, 360]) {
    await page.setViewportSize({ width, height: 640 });
    await page.goto('/');
    await expect(exerciseRows(page)).toHaveCount(11);
    await expectNoHorizontalScroll(page);
    await exerciseRows(page).first().click();
    // Sin RM no hay dial: el detalle muestra el aviso (CAT-A8).
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('Todavía no registraste tu RM en este ejercicio.')).toBeVisible();
    await expectNoHorizontalScroll(page);
  }
});
