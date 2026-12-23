// design-system/02-acento.md: el acento elegido se deriva con aritmética de
// color, igual en la app y en el script anti-parpadeo (spec 007 tech §2).

export type Theme = 'light' | 'dark';

export const ACCENTS = [
  { id: 'blue', label: 'Azul', base: '#33658a' },
  { id: 'sky', label: 'Celeste', base: '#86bbd8' },
  { id: 'olive', label: 'Oliva', base: '#758e4f' },
  { id: 'amber', label: 'Ámbar', base: '#f6ae2d' },
  { id: 'orange', label: 'Naranja', base: '#f26419' },
  { id: 'magenta', label: 'Magenta', base: '#b5278c' },
] as const;

export type AccentId = (typeof ACCENTS)[number]['id'];
export const DEFAULT_ACCENT: AccentId = 'blue';

/** Superficies de tokens.css por tema. `accent-ink` se mide contra la peor (`raised`). */
export const THEME_SURFACES = {
  light: { base: '#ffffff', surface: '#ffffff', raised: '#f4f4f5' },
  dark: { base: '#0a0a0a', surface: '#141416', raised: '#1e1e21' },
} as const;

const INK_DARK = '#0a0a0a';
const INK_LIGHT = '#ffffff';
const MIN_TEXT_CONTRAST = 4.5;
const INK_STEPS = 100;

export type DerivedAccent = {
  accent: string;
  accentStrong: string;
  accentInk: string;
  accentSoft: string;
  onAccent: string;
};

type Rgb = [number, number, number];

function toRgb(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1, 7), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex([r, g, b]: Rgb): string {
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

/** Interpolación lineal RGB de `a` hacia `b`, redondeada por canal. */
export function mix(a: string, b: string, t: number): string {
  const ca = toRgb(a);
  const cb = toRgb(b);
  return toHex(ca.map((c, i) => Math.round(c + ((cb[i] ?? 0) - c) * t)) as Rgb);
}

function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** Lleva `color` hacia `target` de a pasos hasta cruzar 4,5:1 contra `background`. */
function inkFor(color: string, target: string, background: string): string {
  for (let i = 0; i <= INK_STEPS; i++) {
    const candidate = mix(color, target, i / INK_STEPS);
    if (contrastRatio(candidate, background) >= MIN_TEXT_CONTRAST) return candidate;
  }
  return target;
}

export function parseAccentId(value: string | null): AccentId {
  return ACCENTS.find((a) => a.id === value)?.id ?? DEFAULT_ACCENT;
}

export function deriveAccent(id: AccentId, theme: Theme): DerivedAccent {
  const base = ACCENTS.find((a) => a.id === id)?.base ?? ACCENTS[0].base;
  const light = theme === 'light';
  const accent = light ? base : mix(base, '#ffffff', 0.1);
  const softAlpha = Math.round((light ? 0.16 : 0.2) * 255)
    .toString(16)
    .padStart(2, '0');
  return {
    accent,
    accentStrong: light ? mix(accent, '#000000', 0.16) : mix(accent, '#ffffff', 0.18),
    accentInk: light
      ? inkFor(accent, '#000000', THEME_SURFACES.light.raised)
      : inkFor(accent, '#ffffff', THEME_SURFACES.dark.raised),
    accentSoft: `${accent}${softAlpha}`,
    onAccent:
      contrastRatio(INK_DARK, accent) >= contrastRatio(INK_LIGHT, accent) ? INK_DARK : INK_LIGHT,
  };
}
