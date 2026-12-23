import { expect, test } from './fixtures';
import { exerciseRows, expectNoHorizontalScroll, registerNewUser, registerRm } from './helpers';

// TEST-5: el ejemplo del autor. Con un RM de 100 kg se cargan tres series; una hace subir el RM
// estimado; un RM nuevo deja la lista vacía y las tres quedan en el historial, con el de 100.
// SER-A1, A3, A4, A7, A8, A9, A11 y A12.
test('series del RM vigente: cargar, aviso, RM nuevo e historial', async ({ page }) => {
  await registerNewUser(page);
  await registerRm(page, 'DL', 100);
  await exerciseRows(page).filter({ hasText: 'DL' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'DL' })).toBeVisible();

  const section = page.getByRole('region', { name: /^Mis Series/ });
  const toggle = section.getByRole('button', { name: /^Mis Series/ });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(section.getByLabel('Repeticiones')).toBeHidden();
  await toggle.tap();

  const notice = section.getByText(/^Tu RM estimado subió/);
  const add = async (reps: number, kg: number) => {
    await section.getByLabel('Repeticiones').fill(String(reps));
    await section.getByLabel('Carga (kg)').fill(String(kg));
    await section.getByRole('button', { name: 'Agregar serie' }).tap();
    await expect(section.getByRole('listitem').first()).toContainText(`${reps} × ${kg}`);
    await expect(section.getByLabel('Repeticiones')).toBeFocused();
    await expect(section.getByLabel('Repeticiones')).toHaveValue('');
  };
  await add(5, 80);
  await add(3, 90);
  await expect(notice).toBeHidden();
  await add(2, 100);
  await expect(section.getByRole('listitem')).toHaveCount(3);
  await expect(toggle).toHaveText('🏋️ Mis Series · 3');
  await expectNoHorizontalScroll(page);

  // El aviso se ve también con la sección cerrada.
  await toggle.tap();
  await expect(section.getByLabel('Repeticiones')).toBeHidden();
  await expect(notice).toHaveText(/102,86\skg por tu serie de 2 × 100\skg\.$/);

  // Precarga el formulario; el atleta prefiere anotar los 110 que levantó.
  await section.getByRole('button', { name: 'Guardar como RM' }).tap();
  await expect(page.getByLabel('RM (kg)')).toHaveValue('102,86');
  await expect(page.getByLabel('Comentario (opcional)')).toHaveValue(
    'Estimado con 100 kg × 2 reps',
  );
  await page.getByLabel('RM (kg)').fill('110');
  await page.getByRole('button', { name: 'Guardar', exact: true }).tap();

  await expect(page.getByRole('img', { name: /de 110 kg/ })).toBeVisible();
  await expect(toggle).toHaveText('🏋️ Mis Series');
  await expect(notice).toBeHidden();

  // Las tres quedaron con el RM de 100, y verlas no cambia la calculadora.
  await page.getByRole('button', { name: 'Historial' }).tap();
  const history = page.getByRole('list', { name: 'Historial', exact: true });
  const old = history.getByRole('button', { name: /3 series/ });
  await old.tap();
  await expect(old).toHaveAttribute('aria-expanded', 'true');
  const series = history.getByRole('list', { name: /^Series del RM/ }).getByRole('listitem');
  await expect(series).toHaveText([/^2 × 100/, /^3 × 90/, /^5 × 80/]);
  await expect(page.getByRole('img', { name: /de 110 kg/ })).toBeVisible();
  await expectNoHorizontalScroll(page);
});

// SER-A5: lo que se borra no vuelve al recargar.
test('borrar una serie', async ({ page }) => {
  await registerNewUser(page);
  await registerRm(page, 'Snatch', 60);
  await exerciseRows(page).filter({ hasText: 'Snatch' }).click();

  const section = page.getByRole('region', { name: /^Mis Series/ });
  const toggle = section.getByRole('button', { name: /^Mis Series/ });
  await toggle.tap();
  await section.getByLabel('Repeticiones').fill('5');
  await section.getByLabel('Carga (kg)').fill('45,5');
  await section.getByRole('button', { name: 'Agregar serie' }).tap();
  await expect(toggle).toHaveText('🏋️ Mis Series · 1');

  const trash = section.getByRole('button', { name: /^Borrar serie de 5 × 45,5/ });
  await trash.tap();
  const dialog = page.getByRole('dialog', { name: '¿Borrar esta serie?' });
  await dialog.getByRole('button', { name: 'Cancelar' }).tap();
  await expect(trash).toBeFocused();

  await trash.tap();
  await dialog.getByRole('button', { name: 'Borrar' }).tap();
  await expect(toggle).toHaveText('🏋️ Mis Series');
  await expect(toggle).toBeFocused();

  await page.reload();
  await expect(toggle).toHaveText('🏋️ Mis Series');
});
