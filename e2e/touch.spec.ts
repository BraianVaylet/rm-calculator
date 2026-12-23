import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { exerciseRows, registerNewUser, registerRm } from './helpers';

const MIN = 44;

/**
 * Controles visibles que no llegan a 44×44, y pares cuyas áreas se pisan (USO-A3). Los
 * radios y casillas nativos van ocultos: se toca su etiqueta.
 */
const touchProblems = (page: Page) =>
  page.evaluate((min) => {
    // Desde arriba: con la página desplazada, el contenido pasa por debajo del encabezado pegado.
    window.scrollTo({ top: 0, behavior: 'instant' });
    const selector =
      'a[href], button, label:has(input[type=checkbox]), .bv-segmented label, input:not([type=radio], [type=checkbox]), textarea';
    // La lista pasa por debajo de una barra fija al desplazarse: no son vecinos.
    const isFixed = (node: Element | null): boolean =>
      node !== null && (getComputedStyle(node).position === 'fixed' || isFixed(node.parentElement));
    const items = [...document.querySelectorAll<HTMLElement>(selector)]
      .filter((node) => node.checkVisibility())
      .map((node) => ({
        name: node.getAttribute('aria-label') ?? node.textContent?.trim() ?? node.tagName,
        node,
        box: node.getBoundingClientRect(),
        fixed: isFixed(node),
      }));
    // Medio píxel de tolerancia: el navegador redondea posiciones.
    const small = items
      .filter(({ box }) => box.width < min - 0.5 || box.height < min - 0.5)
      .map(({ name, box }) => `${name}: ${Math.round(box.width)}×${Math.round(box.height)}`);
    const overlapping = items.flatMap((a, i) =>
      items
        .slice(i + 1)
        .filter(
          (b) =>
            !a.node.contains(b.node) &&
            !b.node.contains(a.node) &&
            // El botón de borrar vive adentro del campo de búsqueda a propósito.
            !b.node.classList.contains('bv-search__clear') &&
            Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left) > 0.5 &&
            a.fixed === b.fixed &&
            Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top) > 0.5,
        )
        .map((b) => `${a.name} / ${b.name}`),
    );
    return { small, overlapping };
  }, MIN);

// USO-A2, USO-A3: con las dos medidas de celular chico, en cada pantalla con controles.
// «Mis Series» (SER-A3, A5) y el historial van abiertos: dos campos lado a lado y tachos apilados.
test('los controles miden 44 px o más, sin pisarse, y los campos usan 16 px', async ({ page }) => {
  await registerNewUser(page);
  await registerRm(page, 'Back SQ', 100);
  const series = page.getByRole('region', { name: /^Mis Series/ });
  const openSeries = () => series.getByRole('button', { name: /^Mis Series/ }).click();
  await exerciseRows(page).filter({ hasText: 'Back SQ' }).click();
  await openSeries();
  for (const [reps, kg] of [
    ['5', '80'],
    ['2', '100'],
  ] as const) {
    await series.getByLabel('Repeticiones').fill(reps);
    await series.getByLabel('Carga (kg)').fill(kg);
    await series.getByRole('button', { name: 'Agregar serie' }).click();
    await expect(series.getByRole('listitem').first()).toContainText(`${reps} × ${kg}`);
  }

  for (const width of [320, 360]) {
    await page.setViewportSize({ width, height: 640 });
    await page.goto('/');
    await expect(exerciseRows(page).first()).toBeVisible();
    expect(await touchProblems(page), `inicio a ${width}`).toEqual({ small: [], overlapping: [] });

    await exerciseRows(page).filter({ hasText: 'Back SQ' }).click();
    await page.getByRole('button', { name: 'Historial' }).click();
    // Con el catálogo, el historial lleva editar y borrar pegados a cada fila.
    await expect(page.getByRole('button', { name: /^Borrar registro/ })).toBeVisible();
    await openSeries();
    await expect(series.getByRole('button', { name: /^Borrar serie/ })).toHaveCount(2);
    expect(await touchProblems(page), `detalle a ${width}`).toEqual({
      small: [],
      overlapping: [],
    });
    const sizes = await page
      .locator('input[type=text]')
      .evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).fontSize));
    expect(new Set(sizes)).toEqual(new Set(['16px']));

    for (const path of ['/cuenta', '/estadisticas', '/exercises/new']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      expect(await touchProblems(page), `${path} a ${width}`).toEqual({
        small: [],
        overlapping: [],
      });
    }
  }
});
