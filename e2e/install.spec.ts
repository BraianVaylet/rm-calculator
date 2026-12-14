import { expect, test } from './fixtures';
import { registerNewUser } from './helpers';

// APA-A12 (FE-16) con UA de iPhone (proyecto iphone, Chromium): sin prompt nativo, el aviso trae los
// pasos de APA-A8. En Chromium headless no hay `beforeinstallprompt`: ahí lo cubren
// los tests de componente con un prompt simulado.
test.use({ silenceInstallPrompt: false });

test('en iPhone el aviso para instalar sale al entrar y «Ahora no» lo silencia', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'iphone', 'solo con UA de iPhone');
  await registerNewUser(page);
  const dialog = page.getByRole('dialog', { name: 'Instalá la app' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('listitem')).toHaveCount(3);
  await expect(dialog.getByRole('button', { name: 'Instalar' })).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Ahora no' }).click();
  await expect(dialog).toBeHidden();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Tus ejercicios' })).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Instalá la app' })).toHaveCount(0);
});
