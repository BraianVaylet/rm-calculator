import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LOGO } from '../domain/brand';
import type { SharedMark } from '../domain/share';
import { drawMark, loadBoxLogo, MARK_IMAGE } from './markImage';

// COM-A7. jsdom no dibuja: un contexto que anota qué se escribió, dónde y con qué tamaño. El
// PNG de verdad se prueba en e2e/share-mark.spec.ts.

type Written = { text: string; left: number; right: number; top: number; bottom: number };

const LOOK = { base: 'negro', ink: 'blanco', font: 'Montserrat' };
const boxLogo = { width: 333, height: 121 } as HTMLImageElement;

function draw(mark: Partial<SharedMark> = {}) {
  const written: Written[] = [];
  const colors = new Set<unknown>();
  const strokes: unknown[] = [];
  const images: { top: number; bottom: number }[] = [];
  const fills: unknown[][] = [];
  const ctx = {
    font: '',
    fillStyle: '',
    strokeStyle: '',
    textAlign: 'left',
    letterSpacing: '0px',
    measureText(text: string) {
      const size = Number(/(\d+(?:\.\d+)?)px/.exec(this.font)?.[1]);
      return { width: text.length * (size * 0.6 + Number.parseFloat(this.letterSpacing)) };
    },
    fillRect(...box: number[]) {
      fills.push([this.fillStyle, ...box]);
    },
    fillText(text: string, x: number, y: number) {
      const { width } = this.measureText(text);
      const size = Number(/(\d+(?:\.\d+)?)px/.exec(this.font)?.[1]);
      const left = this.textAlign === 'center' ? x - width / 2 : x;
      colors.add(this.fillStyle);
      written.push({ text, left, right: left + width, top: y - size * 0.75, bottom: y });
    },
    stroke(path?: unknown) {
      colors.add(this.strokeStyle);
      if (path) strokes.push(path);
    },
    drawImage(image: unknown, _x: number, y: number, _w: number, h: number) {
      expect(image).toBe(boxLogo);
      images.push({ top: y, bottom: y + h });
    },
    ...Object.fromEntries(
      ['save', 'restore', 'translate', 'scale', 'rotate', 'beginPath', 'arc', 'closePath'].map(
        (name) => [name, () => {}],
      ),
    ),
  };
  drawMark(
    ctx as unknown as CanvasRenderingContext2D,
    { name: 'Snatch', gimnastico: false, value: 70, gain: null, fresh: false, ...mark },
    { ...LOOK, boxLogo },
  );
  return { written, texts: written.map((w) => w.text), colors, strokes, images, fills };
}

describe('drawMark (COM-A7)', () => {
  beforeEach(() => {
    vi.stubGlobal('Path2D', class {});
    return () => vi.unstubAllGlobals();
  });

  it('un RM nuevo: app, título, ejercicio, valor, diferencia y la cuenta del box', () => {
    const { texts, strokes, images } = draw({ fresh: true, gain: 5 });
    expect(texts).toEqual([
      "RM DN'T-QT.",
      'NUEVO RM',
      'Snatch',
      '70',
      'kg',
      '+5 kg',
      '@dontquit.bahiablanca',
    ]);
    expect(strokes).toHaveLength(LOGO.paths.length);
    expect(images).toHaveLength(1);
  });

  it.each<[string, Partial<SharedMark>, string[]]>([
    ['el primero no lleva diferencia', { fresh: true }, ['NUEVO RM', 'Snatch', '70', 'kg']],
    ['en cualquier momento', { value: 72.5 }, ['MI RM', 'Snatch', '72,5', 'kg']],
    [
      'gimnástico nuevo',
      { name: 'Dominadas', gimnastico: true, value: 12, gain: 1, fresh: true },
      ['NUEVA MARCA', 'Dominadas', '12', 'reps', '+1 rep'],
    ],
    [
      'gimnástico en singular',
      { name: 'Muscle-up', gimnastico: true, value: 1 },
      ['MI MARCA', 'Muscle-up', '1', 'rep'],
    ],
  ])('%s', (_case, mark, expected) => {
    expect(draw(mark).texts.slice(1, -1)).toEqual(expected);
  });

  it('fondo entero en `base` y todo lo escrito en `ink`; el lema no está', () => {
    const { fills, colors, texts } = draw({ fresh: true, gain: 5 });
    expect(fills).toEqual([[LOOK.base, 0, 0, 1080, 1920]]);
    expect([...colors]).toEqual([LOOK.ink]);
    expect(texts.join(' ').toLowerCase()).not.toContain('promesa');
  });

  it.each<[string, Partial<SharedMark>]>([
    ['lo común', { fresh: true, gain: 5 }],
    [
      'un nombre de 60 en varias palabras',
      { name: 'Hang squat clean + push jerk '.repeat(3).slice(0, 60), fresh: true, gain: 2.5 },
    ],
    ['un nombre de 60 sin espacios', { name: 'M'.repeat(60) }],
    ['un valor largo', { value: 1234.25, fresh: true, gain: 1000.75 }],
  ])('%s: entra en el recorte 4:5 del centro, sin pisarse', (_case, mark) => {
    const { written, images } = draw(mark);
    const { width, height, safe } = MARK_IMAGE;
    expect((safe.bottom - safe.top) / width).toBeCloseTo(5 / 4);
    expect(safe.top).toBe(height - safe.bottom);
    for (const { left, right, top, bottom } of written) {
      expect(left).toBeGreaterThanOrEqual(safe.side - 0.5);
      expect(right).toBeLessThanOrEqual(width - safe.side + 0.5);
      expect(top).toBeGreaterThanOrEqual(safe.top);
      expect(bottom).toBeLessThanOrEqual(safe.bottom);
    }
    // Valor y unidad comparten renglón; el resto va uno debajo del otro.
    const rows = written.filter((w) => !['kg', 'rep', 'reps'].includes(w.text));
    for (const [index, row] of rows.entries()) {
      if (index > 0) expect(row.top).toBeGreaterThan(rows[index - 1]?.bottom ?? 0);
    }
    expect(images[0]?.top).toBeGreaterThan(rows.at(-2)?.bottom ?? 0);
  });

  it('un nombre largo baja de renglón sin perder palabras', () => {
    const name = 'Hang squat clean + push jerk con pausa de 3 segundos';
    const { texts } = draw({ name });
    const lines = texts.slice(2, -3);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.length).toBeLessThanOrEqual(3);
    expect(lines.join(' ')).toBe(name);
  });
});

// COM-A12. El logo es lo único de la imagen que viene de la red.
describe('loadBoxLogo', () => {
  const decode = vi.fn<() => Promise<void>>();

  beforeEach(() => {
    decode.mockReset().mockResolvedValue(undefined);
    vi.stubGlobal(
      'Image',
      class {
        src = '';
        decode = decode;
      },
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it('si falla lo vuelve a pedir, y cuando lo tiene no lo pide más', async () => {
    decode.mockRejectedValueOnce(new Error('sin red'));
    await expect(loadBoxLogo()).rejects.toThrow('sin red');
    const logo = await loadBoxLogo();
    expect(logo.src).toMatch(/dont-quit/);
    expect(await loadBoxLogo()).toBe(logo);
    expect(decode).toHaveBeenCalledTimes(2);
  });
});
