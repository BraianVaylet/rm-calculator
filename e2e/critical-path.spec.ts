import { expect, test } from './fixtures';
import { exerciseRows, expectNoHorizontalScroll, registerNewUser, tapCounter } from './helpers';

test('registro, Home con los 11 ejercicios y la carga del 85 % en ≤ 3 toques', async ({ page }) => {
  await registerNewUser(page);
  await expect(exerciseRows(page)).toHaveCount(11);

  const taps = tapCounter();
  await taps.tap(exerciseRows(page).filter({ hasText: 'Back SQ' }));
  await expect(page.getByRole('heading', { level: 1, name: 'Back SQ' })).toBeVisible();
  await taps.tap(page.getByRole('button', { name: /^85 %/ }));

  // Precarga: RM de 20 kg. 85 % = 17 kg, ya múltiplo de 0,5 (Aproximado por defecto).
  await expect(page.getByRole('img', { name: /^85 % de 20 kg: 17 kg/ })).toBeVisible();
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
    await expect(page.getByRole('img', { name: /% de .* kg/ })).toBeVisible();
    await expectNoHorizontalScroll(page);
  }
});
