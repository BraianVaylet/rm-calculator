import { expect, test } from './fixtures';
import { exerciseRows, registerNewUser, registerRm } from './helpers';

// CAT-A14, CAT-A15: el profe borra un ejercicio del catálogo en el que el atleta tiene
// marcas; el atleta lo ve «Eliminado por el profe» y lo conserva como propio.
//
// Corre en el proyecto `catalog-changes`, después de los dos dispositivos: escribe en el
// catálogo compartido, y un ítem de más rompería el «11 sin RM» de los otros specs. Lo
// escribe con `Bearer owner` (solo existe en el emulador), como el borrado lógico del profe.
const FIRESTORE_REST =
  'http://127.0.0.1:8080/v1/projects/demo-rm-calculator/databases/(default)/documents';
const OWNER = { Authorization: 'Bearer owner' };

test('el profe borra un ejercicio con marcas y el atleta lo conserva', async ({
  page,
  request,
}) => {
  const id = `e2e-${crypto.randomUUID()}`;
  const name = `Bear Complex ${id.slice(4, 8)}`;
  const now = new Date().toISOString();
  const created = await request.patch(`${FIRESTORE_REST}/catalog/${id}`, {
    headers: OWNER,
    data: {
      fields: {
        name: { stringValue: name },
        gimnastico: { booleanValue: false },
        observacion: { nullValue: null },
        deleted: { booleanValue: false },
        createdAt: { timestampValue: now },
        updatedAt: { timestampValue: now },
      },
    },
  });
  expect(created.ok()).toBe(true);

  try {
    await registerNewUser(page);
    await registerRm(page, name, 60);

    const removed = await request.patch(
      `${FIRESTORE_REST}/catalog/${id}?updateMask.fieldPaths=deleted&updateMask.fieldPaths=updatedAt`,
      {
        headers: OWNER,
        data: {
          fields: {
            deleted: { booleanValue: true },
            updatedAt: { timestampValue: new Date().toISOString() },
          },
        },
      },
    );
    expect(removed.ok()).toBe(true);

    // CAT-A12: llega solo, sin recargar. CAT-A14: la fila sigue con su marca.
    const row = exerciseRows(page).filter({ hasText: name });
    await expect(row).toContainText('Eliminado por el profe');
    await expect(row).toContainText('60');

    await row.click();
    await expect(
      page.getByRole('heading', { name: 'El profe eliminó este ejercicio' }),
    ).toBeVisible();
    await expect(page.getByText('Recomendado')).toBeVisible();
    await page.getByRole('button', { name: 'Conservar' }).click();

    // CAT-A15: pasa a ser propio, con su marca y sin aviso.
    await expect(
      page.getByRole('heading', { name: 'El profe eliminó este ejercicio' }),
    ).toBeHidden();
    await expect(page.getByText('Recomendado')).toBeHidden();
    await expect(page.getByRole('img', { name: /de 60 kg/ })).toBeVisible();
    await page.getByRole('link', { name: 'Volver a Ejercicios' }).click();
    await expect(exerciseRows(page).filter({ hasText: name })).not.toContainText(
      'Eliminado por el profe',
    );
  } finally {
    // Que no quede en el catálogo visible si el test falla antes del borrado.
    await request.patch(`${FIRESTORE_REST}/catalog/${id}?updateMask.fieldPaths=deleted`, {
      headers: OWNER,
      data: { fields: { deleted: { booleanValue: true } } },
    });
  }
});
