import { describe, expect, it } from 'vitest';
import dsBundle from '../../design-system/components/bundle.css?raw';
import dsTokens from '../../design-system/tokens.css?raw';
import { deriveAccent, type Theme } from '../domain/accent';
import app from './app.css?raw';
import bundle from './bundle.css?raw';
import tokens from './tokens.css?raw';

/** Variables declaradas en el bloque del tema (`:root, [data-theme="light"]` o `[data-theme="dark"]`). */
function themeBlock(source: string, theme: Theme): Record<string, string> {
  const css = source.replace(/\/\*[\s\S]*?\*\//g, '');
  const selector = theme === 'light' ? ':root, [data-theme="light"]' : '[data-theme="dark"]';
  const start = css.indexOf(`${selector} {`);
  const body = css.slice(start, css.indexOf('}', start));
  return Object.fromEntries(
    [...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]?.trim()]),
  );
}

describe('copias del design system', () => {
  it('los CSS llegan con contenido a los tests (guarda contra comparar vacío con vacío)', () => {
    for (const css of [dsTokens, dsBundle, tokens, bundle])
      expect(css.length).toBeGreaterThan(1000);
  });

  it('src/styles/tokens.css es idéntica a design-system/tokens.css (pnpm sync:ds)', () => {
    expect(tokens).toBe(dsTokens);
  });

  it('src/styles/bundle.css es idéntica a design-system/components/bundle.css (pnpm sync:ds)', () => {
    expect(bundle).toBe(dsBundle);
  });
});

describe('tokens.css', () => {
  it('el dial de carga mide 168 px (FE-31): entra debajo de los porcentajes a 360×640', () => {
    // Va en el `:root` de medidas, no en un bloque de tema.
    expect(dsTokens.match(/--size-dial:\s*([^;]+);/)?.[1]).toBe('168px');
  });

  it.each(['light', 'dark'] as const)(
    'el acento por defecto en %s coincide con deriveAccent (lo que pinta el primer paint sin preferencia)',
    (theme) => {
      const vars = themeBlock(tokens, theme);
      const derived = deriveAccent('blue', theme);
      expect({
        accent: vars['--accent'],
        strong: vars['--accent-strong'],
        ink: vars['--accent-ink'],
        soft: vars['--accent-soft'],
        on: vars['--on-accent'],
      }).toEqual({
        accent: derived.accent,
        strong: derived.accentStrong,
        ink: derived.accentInk,
        soft: derived.accentSoft,
        on: derived.onAccent,
      });
    },
  );
});

describe('bundle.css', () => {
  it('el mensaje del campo no suma margen al gap de .bv-field (revisión UI-2)', () => {
    for (const cls of ['error', 'help']) {
      const rule = bundle.match(new RegExp(`\\.bv-field__${cls}\\s*\\{([^}]*)\\}`))?.[1] ?? '';
      expect(rule).toMatch(/margin:\s*0/);
    }
  });

  it('el spinner dentro de un botón hereda su color, on-accent en el primario (revisión UI-2)', () => {
    expect(bundle).toMatch(/\.bv-button \.bv-spinner\s*\{[^}]*color:\s*inherit/);
  });

  it('el estado de una fila de estadísticas se encoge y parte en vez de aplastar el nombre (FE-19)', () => {
    const rule = app.match(/\.bv-stats__status\s*\{[^}]*\}/)?.[0] ?? '';
    expect(rule).toMatch(/flex:\s*0 1 auto/);
    expect(rule).toMatch(/max-width:\s*45%/);
    expect(rule).not.toMatch(/nowrap/);
  });

  it('el botón soft se pinta igual que el chip de carga elegido (decisión 2026-12-16)', () => {
    const pick = (selector: string) =>
      bundle.match(new RegExp(`${selector}\\s*\\{([^}]*)\\}`))?.[1] ?? '';
    const chip = pick('\\.bv-pct\\[aria-pressed="true"\\]');
    const soft = pick('\\.bv-button\\[data-variant="soft"\\]');
    for (const decl of [/border-color:\s*var\(--accent\)/, /background:\s*var\(--accent-soft\)/]) {
      expect(chip).toMatch(decl);
      expect(soft).toMatch(decl);
    }
    // Como texto nunca `accent` (regla 7): tinta normal, igual que el chip.
    expect(soft).toMatch(/color:\s*var\(--ink\)/);
  });

  it('MEJ-A1: el badge `selected` se pinta igual que el chip de carga elegido', () => {
    const pick = (selector: string) =>
      bundle.match(new RegExp(`${selector}\\s*\\{([^}]*)\\}`))?.[1] ?? '';
    const badge = pick('\\.bv-badge\\[data-tone="selected"\\]');
    expect(badge).toMatch(/border-color:\s*var\(--accent\)/);
    expect(badge).toMatch(/background:\s*var\(--accent-soft\)/);
    expect(badge).toMatch(/color:\s*var\(--ink\)/);
  });

  it('MEJ-A15: en auth el logo va centrado, más grande que `lg` y con el nombre debajo', () => {
    const pick = (selector: string) =>
      bundle.match(new RegExp(`${selector}\\s*\\{([^}]*)\\}`))?.[1] ?? '';
    const brand = pick('\\.bv-auth__brand');
    expect(brand).toMatch(/flex-direction:\s*column/);
    expect(brand).toMatch(/align-items:\s*center/);
    // Alto que acompaña la pantalla, con piso por encima de los 52px de `bv-logo--lg`.
    const logo = pick('\\.bv-auth__brand \\.bv-logo');
    const floor = Number(logo.match(/height:\s*clamp\((\d+)px/)?.[1]);
    expect(floor).toBeGreaterThan(52);
    expect(logo).toMatch(/width:\s*auto/);
    // El nombre como en la pantalla de inicio: sans 600.
    const name = pick('\\.bv-auth__name');
    expect(name).toMatch(/font-weight:\s*600/);
    expect(name).toMatch(/color:\s*var\(--ink\)/);
  });

  it('la pastilla del selector de acento llega al mínimo táctil (decisión UI-3)', () => {
    const rule = bundle.match(/\.bv-swatch\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(rule).toMatch(/width:\s*var\(--size-control-md\)/);
    expect(rule).toMatch(/height:\s*var\(--size-control-md\)/);
  });

  it('la opción de Segmented llega al mínimo táctil (decisión UI-2)', () => {
    const rule = bundle.match(/\.bv-segmented label\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(rule).toMatch(/height:\s*var\(--size-control-md\)/);
  });

  it('USO-A14: un título largo se corta con puntos suspensivos y no tapa las acciones', () => {
    const title = bundle.match(/\.bv-header__title\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(title).toMatch(/flex:\s*1 1 auto/);
    expect(title).toMatch(/min-width:\s*0/);
    expect(title).toMatch(/overflow:\s*hidden/);
    expect(title).toMatch(/text-overflow:\s*ellipsis/);
    expect(title).toMatch(/white-space:\s*nowrap/);
    const actions = bundle.match(/\.bv-header__actions\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(actions).toMatch(/flex:\s*0 0 auto/);
  });

  it('USO-A16: sin barra fija el contenido llega abajo y respeta el borde del teléfono', () => {
    const css = app.replace(/\/\*[\s\S]*?\*\//g, '');
    const main = css.match(/\n\.bv-main\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(main).toMatch(/padding-bottom:\s*calc\([^;]*env\(safe-area-inset-bottom\)/);
    expect(main).not.toMatch(/space-28/);
    // Solo donde hay barra fija se reserva su alto.
    const withBar = css.match(/\.bv-main:has\(\.bv-cta-bar--fixed\)\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(withBar).toMatch(/padding-bottom:\s*calc\(var\(--space-28\)/);
  });

  it('USO-A16: el «+» va relleno de acento, con el radio de los botones y hasta el borde', () => {
    const rule = bundle.match(/\.bv-icon-button\[data-tone="accent"\]\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(rule).toMatch(/background:\s*var\(--accent\)/);
    expect(rule).toMatch(/color:\s*var\(--on-accent\)/);
    const radius = bundle.match(/\n\.bv-button\s*\{[^}]*(border-radius:[^;]+);/)?.[1];
    expect(radius).toBe('border-radius: var(--radius-md)');
    expect(rule).toContain(radius);
    // Con relleno, lo que termina en el borde de la columna es el botón y no su ícono.
    const title = app.match(/\.bv-home-title\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(title).toMatch(/justify-content:\s*space-between/);
    expect(title).not.toMatch(/margin-inline-end/);
  });

  it('USO-A18: «Eliminar cuenta» es texto en `danger` con el mínimo táctil', () => {
    expect(bundle).toMatch(/\.bv-link\[data-tone="danger"\]\s*\{[^}]*color:\s*var\(--danger\)/);
    const rule = app.match(/\.bv-account__delete \.bv-link\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(rule).toMatch(/min-height:\s*var\(--size-control-md\)/);
  });

  // UI-8: reglas que nombran `selector:active`, sueltas o en una lista con comas.
  const activeRules = (source: string, selector: string) =>
    source
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .split('}')
      .map((rule) => rule.split('{'))
      .filter(([selectors]) =>
        selectors?.split(',').some((part) => part.trim().startsWith(`${selector}:active`)),
      )
      .map(([, body]) => body ?? '');

  it.each([
    '.bv-button[data-variant="primary"]',
    '.bv-button[data-variant="secondary"]',
    '.bv-button[data-variant="soft"]',
    '.bv-button[data-variant="ghost"]',
    '.bv-button[data-variant="danger"]',
    '.bv-icon-button',
    '.bv-icon-button[data-tone="accent"]',
    '.bv-pct',
    '.bv-segmented label',
    '.bv-row',
    '.bv-hrow',
    '.bv-collapse__toggle',
    '.bv-swatch',
    '.bv-link',
    '.bv-check',
  ])('USO-A1: %s cambia al presionarlo, sin moverse', (selector) => {
    const rules = activeRules(bundle, selector);
    expect(rules).not.toHaveLength(0);
    for (const body of rules) expect(body).not.toMatch(/transform|scale|translate/);
  });

  it('USO-A1: .bv-note__toggle también, desde app.css', () => {
    expect(activeRules(app, '.bv-note__toggle')).not.toHaveLength(0);
  });

  it('una fila del historial que no se toca no responde al dedo ni al mouse (SER-A8)', () => {
    // Es un <div>: la misma fila, sin cursor ni estados de botón.
    const rules = bundle.replace(/\/\*[\s\S]*?\*\//g, '').match(/\.bv-hrow[^{},]*\{[^}]*\}/g) ?? [];
    const interactive = rules.filter((rule) => /:hover|:active|cursor/.test(rule));
    expect(interactive).toHaveLength(3);
    for (const rule of interactive) expect(rule).toMatch(/:where\(button\)/);
  });

  it('un panel plegable con [hidden] se oculta aunque su clase le dé display (EST-A4)', () => {
    // `.bv-stack` pone display: flex, que gana sobre el display: none del atributo.
    expect(bundle).toMatch(/\.bv-collapse__panel\[hidden\]\s*\{[^}]*display:\s*none/);
  });

  it('USO-A2: los campos usan 16 px, para que el iPhone no haga zoom al enfocar', () => {
    const rule = bundle.match(/\.bv-field__input\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(rule).toMatch(/font-size:\s*16px/);
  });

  it('USO-A3: IconButton llega al mínimo táctil con el mismo ícono', () => {
    const rule = bundle.match(/\.bv-icon-button\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(rule).toMatch(/width:\s*var\(--size-control-md\)/);
    expect(rule).toMatch(/height:\s*var\(--size-control-md\)/);
    expect(bundle).toMatch(/\.bv-icon-button svg\s*\{\s*width:\s*20px/);
  });

  it('UI-8: las opciones de Segmented van en sans; mono queda para datos numéricos', () => {
    const rule = bundle.match(/\.bv-segmented label\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(rule).toMatch(/font-family:\s*var\(--font-sans\)/);
  });

  it('el arco del dial anima 500 ms y no se mueve con movimiento reducido (CAL-A7)', () => {
    expect(bundle).toMatch(/\.bv-dial__arc\s*\{[^}]*transition:\s*stroke-dashoffset \.5s/);
    const reduced =
      bundle.match(/@media \(prefers-reduced-motion: reduce\)\s*\{([\s\S]*?)\n\}/)?.[1] ?? '';
    expect(reduced).toMatch(/\.bv-dial__arc\s*\{\s*transition:\s*none;?\s*\}/);
  });

  it('no tiene colores crudos: todo valor de color es un token (Art. II)', () => {
    const withoutComments = bundle.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(withoutComments.match(/#[0-9a-f]{3,8}\b/gi)).toBeNull();
  });
});

describe('app.css (adaptaciones propias)', () => {
  const css = app.replace(/\/\*[\s\S]*?\*\//g, '');

  it('trae contenido y no tiene colores crudos ni funciones de color', () => {
    expect(app.length).toBeGreaterThan(200);
    expect(css.match(/#[0-9a-f]{3,8}\b/gi)).toBeNull();
    expect(css).not.toMatch(/\b(rgb|rgba|hsl|hsla|oklch)\(/i);
  });

  it('no pisa el display del <dialog> cerrado', () => {
    // Un display sin [open] mostraría el diálogo cerrado.
    expect(css).not.toMatch(/\.bv-dialog\s*\{[^}]*display\s*:/);
  });

  it('no bloquea el scroll tocando html ni body (contención con overscroll-behavior)', () => {
    expect(css).not.toMatch(/(^|[\s,}])(html|body)\s*\{[^}]*overflow/);
    expect(css).toMatch(/\.bv-dialog::backdrop\s*\{[^}]*overscroll-behavior:\s*contain/);
  });

  it('no repite reglas que ya viven en bundle.css', () => {
    expect(css).not.toMatch(/\.bv-field__(error|help)/);
    expect(css).not.toMatch(/\.bv-spinner/);
  });
});
