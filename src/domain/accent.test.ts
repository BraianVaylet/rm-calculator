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
  it('seis acentos con azul por defecto (APA-A4, enmienda DEC-10)', () => {
    expect(ACCENTS.map((a) => [a.id, a.label, a.base])).toEqual([
      ['blue', 'Azul', '#33658a'],
      ['sky', 'Celeste', '#86bbd8'],
      ['olive', 'Oliva', '#758e4f'],
      ['amber', 'Ámbar', '#f6ae2d'],
      ['orange', 'Naranja', '#f26419'],
      ['magenta', 'Magenta', '#b5278c'],
    ]);
    expect(DEFAULT_ACCENT).toBe('blue');
  });

  // Un id de la paleta v2 guardado en el dispositivo cae en el default sin romper.
  it.each([null, '', 'cyan', 'BLUE'])('un id guardado inválido (%s) cae en azul', (value) => {
    expect(parseAccentId(value)).toBe('blue');
  });
});

describe('contrastRatio (WCAG 2.x)', () => {
  it('negro sobre blanco es 21:1 y un color consigo mismo 1:1', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#777777', '#777777')).toBe(1);
  });
});

// `accent`, `accent-strong` y `on-accent` de la paleta v3. `accent-ink` se prueba
// por los invariantes de la regla (ver BITACORA, DOM-8); la tabla del doc, abajo.
// El azul y el magenta son los acentos oscuros: piden tinta clara encima.
const TABLE: Record<AccentId, { light: string[]; dark: string[] }> = {
  blue: { light: ['#33658a', '#2b5574', '#ffffff'], dark: ['#477496', '#688da9', '#ffffff'] },
  sky: { light: ['#86bbd8', '#719db5', '#0a0a0a'], dark: ['#92c2dc', '#a6cde2', '#0a0a0a'] },
  olive: { light: ['#758e4f', '#627742', '#0a0a0a'], dark: ['#839961', '#99ab7d', '#0a0a0a'] },
  amber: { light: ['#f6ae2d', '#cf9226', '#0a0a0a'], dark: ['#f7b642', '#f8c364', '#0a0a0a'] },
  orange: { light: ['#f26419', '#cb5415', '#0a0a0a'], dark: ['#f37430', '#f58d55', '#0a0a0a'] },
  magenta: { light: ['#b5278c', '#982176', '#ffffff'], dark: ['#bc3d98', '#c860ab', '#ffffff'] },
};

describe('deriveAccent', () => {
  describe.each(Object.keys(TABLE) as AccentId[])('%s', (id) => {
    it.each(['light', 'dark'] as const)(
      'reproduce accent, accent-strong y on-accent de la tabla en %s',
      (theme) => {
        const derived = deriveAccent(id, theme);
        expect([derived.accent, derived.accentStrong, derived.onAccent]).toEqual(TABLE[id][theme]);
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
    expect(deriveAccent('blue', 'light').accentSoft).toBe('#33658a29');
    expect(deriveAccent('blue', 'dark').accentSoft).toBe('#47749633');
  });
});

describe('documentación del design system', () => {
  it('la tabla de design-system/02-acento.md es la salida exacta de deriveAccent', () => {
    const rows = doc
      .split('\n')
      .filter((line) => /^\| (Azul|Celeste|Oliva|Ámbar|Naranja|Magenta) \| `accent-/.test(line))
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
