import { expect, test as setup } from '@playwright/test';
import { exerciseRows, signInAsAdmin } from './helpers';

// TEST-3 / REL-2 paso 4: el catálogo lo precarga el profe al entrar (CAT-A2). Corre una vez,
// antes de los dos dispositivos, para que la app siembre los 11 ejercicios base.
setup('el profe precarga el catálogo', async ({ page, request }) => {
  await signInAsAdmin(page, request);
  await expect(exerciseRows(page)).toHaveCount(11, { timeout: 20_000 });
});
