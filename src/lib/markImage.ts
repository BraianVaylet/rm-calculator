import boxLogoUrl from '../assets/dont-quit.png';
import { BOX, BRAND, LOGO } from '../domain/brand';
import { slugify } from '../domain/exercises';
import { formatNumber } from '../domain/format';
import { markText, type SharedMark } from '../domain/share';

// Imagen para publicar una marca (COM-A7), armada en el dispositivo. Se dibuja en un canvas y no
// a partir de un SVG: un SVG pasado a imagen no carga Montserrat.

const WIDTH = 1080;
const HEIGHT = 1920;
/** El 4:5 del centro: lo que queda si la misma imagen va como publicación. */
const SAFE_HEIGHT = (WIDTH * 5) / 4;

export const MARK_IMAGE = {
  width: WIDTH,
  height: HEIGHT,
  safe: { top: (HEIGHT - SAFE_HEIGHT) / 2, bottom: (HEIGHT + SAFE_HEIGHT) / 2, side: 80 },
} as const;

const CENTER = WIDTH / 2;
const MAX_TEXT = WIDTH - MARK_IMAGE.safe.side * 2;
/** Alto de las mayúsculas y los números de Montserrat, en em. */
const CAP_HEIGHT = 0.7;

type Look = {
  base: string;
  ink: string;
  font: string;
  boxLogo: HTMLImageElement;
};

/** Un renglón o un dibujo: cuánto ocupa y cómo se pinta desde arriba. */
type Block = { height: number; draw: (top: number) => void };

const heightOf = (blocks: readonly Block[]) => blocks.reduce((sum, b) => sum + b.height, 0);
const gap = (height: number): Block => ({ height, draw: () => {} });

function drawAll(blocks: readonly Block[], from: number) {
  let top = from;
  for (const block of blocks) {
    block.draw(top);
    top += block.height;
  }
}

export function drawMark(ctx: CanvasRenderingContext2D, mark: SharedMark, look: Look): void {
  const { safe } = MARK_IMAGE;
  ctx.fillStyle = look.base;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = look.ink;
  ctx.strokeStyle = look.ink;

  const setFont = (weight: number, size: number) => {
    ctx.font = `${weight} ${size}px ${look.font}`;
  };
  const line = (text: string, weight: number, size: number, spacing = 0): Block => ({
    height: size * 1.12,
    draw(top) {
      setFont(weight, size);
      ctx.letterSpacing = `${spacing}px`;
      ctx.textAlign = 'center';
      ctx.fillText(text, CENTER, top + size * ((1.12 + CAP_HEIGHT) / 2));
      ctx.letterSpacing = '0px';
    },
  });

  const { lines, size: nameSize } = fitName(mark.name, (text, size) => {
    setFont(600, size);
    return ctx.measureText(text).width;
  });

  const title = mark.gimnastico
    ? mark.fresh
      ? 'NUEVA MARCA'
      : 'MI MARCA'
    : mark.fresh
      ? 'NUEVO RM'
      : 'MI RM';

  const header = [logoBlock(ctx, 150), gap(24), line(BRAND.name, 600, 52)];
  const body = [
    line(title, 600, 44, 6),
    gap(20),
    ...lines.map((text) => line(text, 600, nameSize)),
    gap(44),
    valueBlock(ctx, mark, setFont),
    ...(mark.gain === null
      ? []
      : [gap(36), pillBlock(ctx, `+${markText(mark.gain, mark.gimnastico)}`, setFont)]),
  ];
  const footer = [boxLogoBlock(ctx, look.boxLogo), gap(24), line(BOX.instagram.handle, 500, 44)];

  // Arriba la app, abajo el box y la marca en el medio de lo que queda.
  const headerEnd = safe.top + heightOf(header);
  const footerStart = safe.bottom - heightOf(footer);
  drawAll(header, safe.top);
  drawAll(body, headerEnd + (footerStart - headerEnd - heightOf(body)) / 2);
  drawAll(footer, footerStart);
}

const NAME_SIZES = [88, 76, 64, 54, 46];
const NAME_LINES = 3;

/** El tamaño más grande con el que el nombre entra en tres renglones. */
function fitName(name: string, measure: (text: string, size: number) => number) {
  const wrapped = NAME_SIZES.map((size) => {
    const lines = wrap(name, (text) => measure(text, size) <= MAX_TEXT);
    return { size, lines, widest: Math.max(...lines.map((text) => measure(text, size))) };
  });
  const fits = wrapped.find((w) => w.lines.length <= NAME_LINES && w.widest <= MAX_TEXT);
  if (fits) return fits;
  // Una palabra sola más ancha que la imagen: se achica hasta que entra.
  const smallest = wrapped[wrapped.length - 1] as (typeof wrapped)[number];
  return { ...smallest, size: smallest.size * Math.min(1, MAX_TEXT / smallest.widest) };
}

function wrap(text: string, fits: (line: string) => boolean): string[] {
  const lines: string[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const last = lines[lines.length - 1];
    if (last !== undefined && fits(`${last} ${word}`)) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

/** El peso, lo más grande de la imagen, con la unidad al lado. */
function valueBlock(
  ctx: CanvasRenderingContext2D,
  { value, gimnastico }: SharedMark,
  setFont: (weight: number, size: number) => void,
): Block {
  const number = formatNumber(value);
  const unit = markText(value, gimnastico).split(' ').at(-1) ?? '';
  const measure = (scale: number) => {
    setFont(600, 320 * scale);
    const numberWidth = ctx.measureText(number).width;
    setFont(600, 112 * scale);
    return { numberWidth, total: numberWidth + 24 * scale + ctx.measureText(unit).width };
  };
  const scale = Math.min(1, MAX_TEXT / measure(1).total);
  const height = 320 * CAP_HEIGHT * scale;
  return {
    // La coma y los rabitos de la «g» y la «p» bajan de la línea.
    height: height + 40 * scale,
    draw(top) {
      const { numberWidth, total } = measure(scale);
      const left = CENTER - total / 2;
      ctx.textAlign = 'left';
      setFont(600, 320 * scale);
      ctx.fillText(number, left, top + height);
      setFont(600, 112 * scale);
      ctx.fillText(unit, left + numberWidth + 24 * scale, top + height);
    },
  };
}

function pillBlock(
  ctx: CanvasRenderingContext2D,
  text: string,
  setFont: (weight: number, size: number) => void,
): Block {
  const size = 52;
  const height = 96;
  return {
    height,
    draw(top) {
      setFont(600, size);
      const half = ctx.measureText(text).width / 2 + 4;
      const middle = top + height / 2;
      // Dos medios círculos unidos: `roundRect` no está en Safari anterior a 16.
      ctx.beginPath();
      ctx.arc(CENTER - half, middle, height / 2, Math.PI / 2, (Math.PI * 3) / 2);
      ctx.arc(CENTER + half, middle, height / 2, -Math.PI / 2, Math.PI / 2);
      ctx.closePath();
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillText(text, CENTER, middle + (size * CAP_HEIGHT) / 2);
    },
  };
}

/** El logo de la app, con la misma geometría que `Logo`. */
function logoBlock(ctx: CanvasRenderingContext2D, height: number): Block {
  const [x = 0, y = 0, width = 1, boxHeight = 1] = LOGO.viewBox.split(' ').map(Number);
  const scale = height / boxHeight;
  return {
    height,
    draw(top) {
      ctx.save();
      ctx.translate(CENTER - (width * scale) / 2, top);
      ctx.scale(scale, scale);
      ctx.translate(-x, -y);
      applyTransform(ctx, LOGO.transform);
      ctx.lineWidth = LOGO.strokeWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const d of LOGO.paths) ctx.stroke(new Path2D(d));
      ctx.restore();
    },
  };
}

/** El `transform` de un SVG aplicado al canvas: solo lo que usa `LOGO`. */
function applyTransform(ctx: CanvasRenderingContext2D, transform: string) {
  for (const [, name, args = ''] of transform.matchAll(/(\w+)\(([^)]*)\)/g)) {
    const [a = 0, b = 0, c = 0] = args.split(' ').map(Number);
    if (name === 'translate') ctx.translate(a, b);
    if (name === 'scale') ctx.scale(a, b);
    if (name === 'rotate') {
      ctx.translate(b, c);
      ctx.rotate((a * Math.PI) / 180);
      ctx.translate(-b, -c);
    }
  }
}

/** Ya es blanco sobre transparente, y va a su tamaño para no perder nitidez. */
function boxLogoBlock(ctx: CanvasRenderingContext2D, image: HTMLImageElement): Block {
  const { width, height } = image;
  return {
    height,
    draw: (top) => ctx.drawImage(image, CENTER - width / 2, top, width, height),
  };
}

let boxLogo: Promise<HTMLImageElement> | null = null;

/**
 * El logo de Don't Quit, que es un archivo aparte. Se pide antes de necesitarlo y queda en
 * memoria: en la primera visita el service worker todavía no responde por la página (APA-A11), y
 * pedirlo recién al compartir falla sin señal (COM-A12). Si no llegó, el próximo pedido reintenta.
 */
export function loadBoxLogo(): Promise<HTMLImageElement> {
  boxLogo ??= decodeBoxLogo().catch((error: unknown) => {
    boxLogo = null;
    throw error;
  });
  return boxLogo;
}

async function decodeBoxLogo() {
  const image = new Image();
  image.src = boxLogoUrl;
  await image.decode();
  return image;
}

/**
 * Dibuja la marca en el canvas de la vista previa y la devuelve como PNG. El canvas lleva
 * `data-theme="dark"`: de ahí salen los colores, con cualquier tema elegido.
 */
export async function renderMark(canvas: HTMLCanvasElement, mark: SharedMark): Promise<File> {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('sin canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const style = getComputedStyle(canvas);
  const font = style.getPropertyValue('--font-sans');
  const [logo] = await Promise.all([loadBoxLogo(), loadFont(font)]);
  drawMark(ctx, mark, {
    base: style.getPropertyValue('--base'),
    ink: style.getPropertyValue('--ink'),
    font,
    boxLogo: logo,
  });
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('sin imagen');
  const slug = slugify(mark.name);
  return new File([blob], slug ? `rm-${slug}.png` : 'rm.png', { type: 'image/png' });
}

/** Un canvas no espera a la fuente. Si no se puede cargar, sale con la del sistema. */
async function loadFont(font: string) {
  await Promise.allSettled(
    [500, 600].map((weight) => document.fonts.load(`${weight} 48px ${font}`)),
  );
}
