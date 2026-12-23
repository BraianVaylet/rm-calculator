import { expect, test } from './fixtures';
import {
  addToCatalog,
  exerciseRows,
  registerNewUser,
  registerRm,
  removeFromCatalog,
} from './helpers';

// USO-A11: lo que el profe suma después de la cuenta lleva «Nuevo» hasta la primera marca.
// Corre en `catalog-changes`: suma un ejercicio al catálogo compartido.
test('un ejercicio nuevo del profe lleva «Nuevo» hasta que se carga una marca', async ({
  page,
  request,
}) => {
  await registerNewUser(page);
  const base = exerciseRows(page).filter({ hasText: 'Back SQ' });
  await expect(base).toBeVisible();

  const name = `Devil Press ${crypto.randomUUID().slice(0, 4)}`;
  const id = await addToCatalog(request, name);
  try {
    const row = exerciseRows(page).filter({ hasText: name });
    await expect(row.getByText('Nuevo', { exact: true })).toBeVisible();
    await expect(base.getByText('Nuevo', { exact: true })).toBeHidden();

    await registerRm(page, name, 45);
    await expect(row).toContainText('45');
    await expect(row.getByText('Nuevo', { exact: true })).toBeHidden();
  } finally {
    await removeFromCatalog(request, id);
  }
});
