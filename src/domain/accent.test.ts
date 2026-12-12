import { describe, expect, it } from 'vitest';
import doc from '../../design-system/02-acento.md?raw';
import {
  ACCENTS,
  type AccentId,
  contrastRatio,
  DEFAULT_ACCENT,
  deriveAccent,
  parseAccentId,
  THEME_SURFACES,
} from './accent';

describe('catálogo', () => {
  it('cinco acentos con cian por defecto (APA-A4, enmienda v2)', () => {
    expect(ACCENTS.map((a) => [a.id, a.label, a.base])).toEqual([
      ['cyan', 'Cian', '#00d8ff'],
      ['green', 'Verde', '#00ff18'],
      ['magenta', 'Magenta', '#ff00e1'],
      ['red', 'Rojo', '#ff0000'],
      ['lime', 'Lima', '#d0ff00'],
    ]);
    expect(DEFAULT_ACCENT).toBe('cyan');
  });

  it.each([null, '', 'orange', 'CYAN'])('un id guardado inválido (%s) cae en cian', (value) => {
    expect(parseAccentId(value)).toBe('cyan');
  });
});

describe('contrastRatio (WCAG 2.x)', () => {
  it('negro sobre blanco es 21:1 y un color consigo mismo 1:1', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#777777', '#777777')).toBe(1);
  });
});

// `accent` y `accent-strong` de la tabla de design-system/02-acento.md. `accent-ink`
// no se compara contra la tabla: sus hex no salen de la regla escrita (verde y
// magenta no se alcanzan mezclando hacia negro) y el rojo en oscuro no llega a
// 4,5:1 sobre raised. Se prueban los invariantes de la regla (ver BITACORA, DOM-8).
const TABLE: Record<AccentId, { light: string[]; dark: string[] }> = {
  cyan: { light: ['#00d8ff', '#00b5d6'], dark: ['#1adcff', '#43e2ff'] },
  green: { light: ['#00ff18', '#00d614'], dark: ['#1aff2f', '#43ff54'] },
  magenta: { light: ['#ff00e1', '#d600bd'], dark: ['#ff1ae4', '#ff43e9'] },
  red: { light: ['#ff0000', '#d60000'], dark: ['#ff1a1a', '#ff4343'] },
  lime: { light: ['#d0ff00', '#afd600'], dark: ['#d5ff1a', '#ddff43'] },
};

describe('deriveAccent', () => {
  describe.each(Object.keys(TABLE) as AccentId[])('%s', (id) => {
    it.each(['light', 'dark'] as const)(
      'reproduce accent y accent-strong de la tabla en %s',
      (theme) => {
        const derived = deriveAccent(id, theme);
        expect([derived.accent, derived.accentStrong]).toEqual(TABLE[id][theme]);
        expect(derived.onAccent).toBe('#0a0a0a');
      },
    );

    it.each(['light', 'dark'] as const)(
      'accent-ink no se aleja del acento más de lo necesario en %s',
      (theme) => {
        const { accent, accentInk } = deriveAccent(id, theme);
        if (accentInk === accent) return;
        expect(contrastRatio(accentInk, THEME_SURFACES[theme].raised)).toBeLessThan(4.7);
      },
    );

    it.each(['light', 'dark'] as const)(
      'accent-ink llega a 4,5:1 sobre base, surface y raised en %s',
      (theme) => {
        const { accentInk } = deriveAccent(id, theme);
        for (const background of Object.values(THEME_SURFACES[theme])) {
          expect(contrastRatio(accentInk, background)).toBeGreaterThanOrEqual(4.5);
        }
      },
    );

    it.each(['light', 'dark'] as const)('on-accent llega a 4,5:1 sobre accent en %s', (theme) => {
      const { accent, onAccent } = deriveAccent(id, theme);
      expect(contrastRatio(onAccent, accent)).toBeGreaterThanOrEqual(4.5);
    });
  });

  it('accent-soft es el acento al 16 % en claro y al 20 % en oscuro', () => {
    expect(deriveAccent('cyan', 'light').accentSoft).toBe('#00d8ff29');
    expect(deriveAccent('cyan', 'dark').accentSoft).toBe('#1adcff33');
  });
});

describe('documentación del design system', () => {
  it('la tabla de design-system/02-acento.md es la salida exacta de deriveAccent', () => {
    const rows = doc
      .split('\n')
      .filter((line) => /^\| (Cian|Verde|Magenta|Rojo|Lima) \| `accent-/.test(line))
      .map((line) => [...line.matchAll(/`(#[0-9a-f]{6})`/g)].map((m) => m[1]));

    expect(rows).toHaveLength(ACCENTS.length);
    ACCENTS.forEach((accent, i) => {
      const light = deriveAccent(accent.id, 'light');
      const dark = deriveAccent(accent.id, 'dark');
      expect(rows[i]).toEqual([
        accent.base,
        light.accent,
        light.accentStrong,
        light.accentInk,
        dark.accent,
        dark.accentStrong,
        dark.accentInk,
        light.onAccent,
      ]);
    });
  });
});
