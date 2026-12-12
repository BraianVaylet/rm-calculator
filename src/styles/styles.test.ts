import { describe, expect, it } from 'vitest';
import dsBundle from '../../design-system/components/bundle.css?raw';
import dsTokens from '../../design-system/tokens.css?raw';
import { deriveAccent, type Theme } from '../domain/accent';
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
  it.each(['light', 'dark'] as const)(
    'el acento por defecto en %s coincide con deriveAccent (lo que pinta el primer paint sin preferencia)',
    (theme) => {
      const vars = themeBlock(tokens, theme);
      const derived = deriveAccent('cyan', theme);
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
  it('no tiene colores crudos: todo valor de color es un token (Art. II)', () => {
    const withoutComments = bundle.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(withoutComments.match(/#[0-9a-f]{3,8}\b/gi)).toBeNull();
  });
});
