import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { LOGO } from '../domain/brand';

// MEJ-A3, MEJ-A13: el ícono de la app instalada es el logo (los dedos cruzados)
// completamente negro sobre fondo blanco. Se decodifican los PNG de verdad: un cambio de color en el SVG que
// no se regeneró también falla.

type Image = { width: number; height: number; channels: number; pixels: Uint8Array };

const CHANNELS: Record<number, number> = { 0: 1, 2: 3, 4: 2, 6: 4 };

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

/** PNG de 8 bits por canal, sin entrelazado: lo que generan los íconos. */
function decodePng(path: string): Image {
  const file = readFileSync(path);
  let offset = 8;
  let width = 0;
  let height = 0;
  let channels = 0;
  const idat: Buffer[] = [];
  while (offset < file.length) {
    const length = file.readUInt32BE(offset);
    const type = file.toString('latin1', offset + 4, offset + 8);
    const data = file.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      expect(data[8], `${path}: profundidad`).toBe(8);
      expect(data[12], `${path}: entrelazado`).toBe(0);
      channels = CHANNELS[data[9] ?? -1] ?? 0;
    }
    if (type === 'IDAT') idat.push(data);
    offset += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const pixels = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const value = raw[y * (stride + 1) + 1 + x] ?? 0;
      const left = x >= channels ? (pixels[y * stride + x - channels] ?? 0) : 0;
      const up = y > 0 ? (pixels[(y - 1) * stride + x] ?? 0) : 0;
      const upLeft = x >= channels && y > 0 ? (pixels[(y - 1) * stride + x - channels] ?? 0) : 0;
      const predicted = [0, left, up, (left + up) >> 1, paeth(left, up, upLeft)][filter ?? 0] ?? 0;
      pixels[y * stride + x] = (value + predicted) & 255;
    }
  }
  return { width, height, channels, pixels };
}

function pixel(image: Image, x: number, y: number): number[] {
  const start = (Math.round(y) * image.width + Math.round(x)) * image.channels;
  return [...image.pixels.subarray(start, start + image.channels)];
}

/** Gris (r = g = b) y opaco: sin ningún color en todo el ícono. */
function isGrayOpaque(image: Image): boolean {
  for (let i = 0; i < image.pixels.length; i += image.channels) {
    const [r, g, b, a] = [...image.pixels.subarray(i, i + image.channels)];
    if (image.channels >= 3 && (r !== g || g !== b)) return false;
    if (image.channels === 4 && a !== 255) return false;
  }
  return true;
}

const PNGS = [
  ['public/icons/icon-192.png', 192],
  ['public/icons/icon-512.png', 512],
  ['public/icons/icon-maskable-512.png', 512],
] as const;

/** Fracción de píxeles con tinta (más oscuros que el gris medio). */
function inkRatio(image: Image): number {
  let ink = 0;
  for (let i = 0; i < image.pixels.length; i += image.channels) {
    if ((image.pixels[i] ?? 255) < 128) ink++;
  }
  return ink / (image.width * image.height);
}

/** Tinta solo dentro del círculo seguro del maskable (80 % del lado). */
function inkInsideSafeZone(image: Image): boolean {
  const center = image.width / 2;
  const radius = image.width * 0.4;
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      const dark = (pixel(image, x, y)[0] ?? 255) < 255;
      if (dark && Math.hypot(x + 0.5 - center, y + 0.5 - center) > radius) return false;
    }
  }
  return true;
}

describe('ícono de la app instalada (MEJ-A3, MEJ-A13)', () => {
  it.each(PNGS)('MEJ-A3: %s es el logo negro sobre blanco', (path, size) => {
    const image = decodePng(path);
    expect([image.width, image.height]).toEqual([size, size]);
    expect(isGrayOpaque(image)).toBe(true);
    const at = (x: number, y: number) => pixel(image, (x / 512) * size, (y / 512) * size)[0];
    // Fondo blanco hasta las esquinas (sin redondeo propio: lo pone el sistema).
    expect(at(2, 2)).toBe(255);
    expect(at(509, 509)).toBe(255);
    // Un contorno: poca tinta, pero tinta de verdad (no un ícono vacío ni relleno).
    const ratio = inkRatio(image);
    expect(ratio).toBeGreaterThan(0.03);
    expect(ratio).toBeLessThan(0.2);
    expect(inkInsideSafeZone(image)).toBe(true);
  });

  it('USO-A19: la imagen de la vista previa es el logo solo, centrado', () => {
    const image = decodePng('public/share.png');
    expect([image.width, image.height]).toEqual([1200, 630]);
    expect(isGrayOpaque(image)).toBe(true);
    expect(inkRatio(image)).toBeGreaterThan(0.02);
    // WhatsApp la recorta a un cuadrado cuando la muestra chica: la tinta entra ahí.
    for (let y = 0; y < image.height; y++) {
      for (const x of [0, 284, 915, 1199]) expect(pixel(image, x, y)[0]).toBe(255);
    }
  });

  it('MEJ-A13: el SVG del manifest es el logo, con fondo blanco y trazos solo negros', () => {
    const svg = readFileSync('public/icons/icon.svg', 'utf8');
    expect(svg).toMatch(/<rect[^>]*fill="#ffffff"/i);
    for (const d of LOGO.paths) expect(svg).toContain(`d="${d}"`);
    const colors = [...svg.matchAll(/(?:stroke|fill)="(#[0-9a-f]{6})"/gi)].map((m) =>
      m[1]?.toLowerCase(),
    );
    expect(new Set(colors)).toEqual(new Set(['#ffffff', '#000000']));
  });

  it.each([
    ['logo-light.svg', '#ffffff', '#000000'],
    ['logo-dark.svg', '#000000', '#ffffff'],
  ])('MEJ-A13: %s es la versión con fondo %s y trazo %s', (file, background, stroke) => {
    const svg = readFileSync(`design-system/assets/Brand/${file}`, 'utf8');
    expect(svg).toMatch(new RegExp(`<rect[^>]*fill="${background}"`, 'i'));
    expect(svg).toMatch(new RegExp(`stroke="${stroke}"`, 'i'));
    for (const d of LOGO.paths) expect(svg).toContain(`d="${d}"`);
  });

  it('MEJ-A13: el favicon también es el logo', () => {
    const svg = readFileSync('public/icons/favicon.svg', 'utf8');
    for (const d of LOGO.paths) expect(svg).toContain(`d="${d}"`);
  });
});
