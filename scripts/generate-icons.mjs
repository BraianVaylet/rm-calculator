// Íconos y versiones del logo (MEJ-A3, MEJ-A13): los dedos cruzados de `LOGO`
// (src/domain/brand.ts) negros sobre blanco. Genera, sin dependencias:
//   public/icons/icon.svg, icon-192/512.png, icon-maskable-512.png y favicon.svg;
//   public/share.png, la vista previa al compartir el link (USO-A19);
//   design-system/assets/Brand/{icon,favicon,logo-light,logo-dark}.svg.
// Los trazos se aplanan en segmentos (cápsulas) y cada píxel se pinta con su distancia
// a la figura (antialias analítico). Uso: `node scripts/generate-icons.mjs` (Node 24
// importa el .ts sin compilar).
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { BRAND, LOGO } from '../src/domain/brand.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const VIEW = 512;
const ATTRIBUTION =
  '<!-- Dedos cruzados: EmojiOne Monotone (JoyPixels), CC BY 4.0, https://creativecommons.org/licenses/by/4.0/ — modificado (espejado, girado, contorno). -->';

/** Matriz [a, b, c, d, e, f] de `LOGO.transform` (rotate, translate y scale en orden). */
function logoMatrix() {
  const multiply = ([a1, b1, c1, d1, e1, f1], [a2, b2, c2, d2, e2, f2]) => [
    a1 * a2 + c1 * b2,
    b1 * a2 + d1 * b2,
    a1 * c2 + c1 * d2,
    b1 * c2 + d1 * d2,
    a1 * e2 + c1 * f2 + e1,
    b1 * e2 + d1 * f2 + f1,
  ];
  let m = [1, 0, 0, 1, 0, 0];
  for (const [, name, args] of LOGO.transform.matchAll(/(\w+)\(([^)]*)\)/g)) {
    const n = args.split(/[\s,]+/).map(Number);
    if (name === 'translate') m = multiply(m, [1, 0, 0, 1, n[0], n[1] ?? 0]);
    if (name === 'scale') m = multiply(m, [n[0], 0, 0, n[1] ?? n[0], 0, 0]);
    if (name === 'rotate') {
      const r = (n[0] * Math.PI) / 180;
      const [cx, cy] = [n[1] ?? 0, n[2] ?? 0];
      m = multiply(m, [1, 0, 0, 1, cx, cy]);
      m = multiply(m, [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0]);
      m = multiply(m, [1, 0, 0, 1, -cx, -cy]);
    }
  }
  return m;
}

/** Los trazos de `LOGO.paths` (solo M, L y C absolutos) como segmentos ya transformados. */
function logoSegments() {
  const [a, b, c, d, e, f] = logoMatrix();
  const apply = ([x, y]) => [a * x + c * y + e, b * x + d * y + f];
  const segments = [];
  for (const path of LOGO.paths) {
    let at = [0, 0];
    for (const [, command, args] of path.matchAll(/([MLC])([^MLC]*)/g)) {
      const n = args
        .trim()
        .split(/[\s,]+/)
        .map(Number);
      if (command === 'M') at = [n[0], n[1]];
      if (command === 'L') {
        segments.push([apply(at), apply([n[0], n[1]])]);
        at = [n[0], n[1]];
      }
      if (command === 'C') {
        const [p0, p1, p2, p3] = [at, [n[0], n[1]], [n[2], n[3]], [n[4], n[5]]];
        let previous = p0;
        for (let i = 1; i <= 24; i++) {
          const t = i / 24;
          const u = 1 - t;
          const point = [0, 1].map(
            (k) =>
              u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k],
          );
          segments.push([apply(previous), apply(point)]);
          previous = point;
        }
        at = p3;
      }
    }
  }
  return segments;
}

const SEGMENTS = logoSegments();
const xs = SEGMENTS.flat().map(([x]) => x);
const ys = SEGMENTS.flat().map(([, y]) => y);
const CENTER = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
const REACH = Math.max(
  ...SEGMENTS.flat().map(([x, y]) => Math.hypot(x - CENTER[0], y - CENTER[1])),
);

/** Trazo del ícono en unidades del logo: más grueso que en la app para aguantar 48 px. */
const ICON_STROKE = 3;
/** Escala al viewBox de 512: lo más lejano del trazo queda a 184 del centro (zona segura: 204,8). */
const SCALE = (184 - (ICON_STROKE / 2) * 4.5) / REACH;

/** `<g>` con el logo centrado en un cuadrado de `size`, trazo `stroke` en unidades del logo. */
function hand(size, scale, stroke, color) {
  const tx = size / 2 - CENTER[0] * scale;
  const ty = size / 2 - CENTER[1] * scale;
  const paths = LOGO.paths.map((d) => `<path d="${d}"></path>`).join('');
  return `  <g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${scale.toFixed(4)})"><g transform="${LOGO.transform}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${paths}</g></g>`;
}

function logoSvg(size, { background, ink, radius = 0, scale, stroke }) {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="${BRAND.name}">`,
    `  ${ATTRIBUTION}`,
    `  <title>${BRAND.name}</title>`,
    `  <rect width="${size}" height="${size}"${radius ? ` rx="${radius}"` : ''} fill="${background}"></rect>`,
    hand(size, scale, stroke, ink),
    '</svg>',
    '',
  ].join('\n');
}

/** Distancia del punto al segmento menos el radio: < 0 adentro del trazo. */
function capsule(px, py, [[x1, y1], [x2, y2]], radius) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = dx * dx + dy * dy;
  const t = length ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / length)) : 0;
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy)) - radius;
}

/** PNG con el logo centrado; el alto manda la escala. */
function png(width, height = width) {
  // Píxel de salida → coordenadas del logo (antes de la escala al viewBox de 512).
  const toLogo = VIEW / height / SCALE;
  const radius = ICON_STROKE / 2;
  const stride = width * 3 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0; // filtro None
    for (let x = 0; x < width; x++) {
      const px = CENTER[0] + (x + 0.5 - width / 2) * toLogo;
      const py = CENTER[1] + (y + 0.5 - height / 2) * toLogo;
      let nearest = Number.POSITIVE_INFINITY;
      for (const segment of SEGMENTS) {
        const distance = capsule(px, py, segment, radius);
        if (distance < nearest) nearest = distance;
      }
      const ink = Math.max(0, Math.min(1, 0.5 - nearest / toLogo));
      const value = Math.round(255 * (1 - ink));
      raw.fill(value, y * stride + 1 + x * 3, y * stride + 1 + x * 3 + 3);
    }
  }
  const chunk = (type, data) => {
    const head = Buffer.alloc(8);
    head.writeUInt32BE(data.length, 0);
    head.write(type, 4, 'latin1');
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])) >>> 0, 0);
    return Buffer.concat([head, data, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.set([8, 2, 0, 0, 0], 8); // 8 bits, RGB, sin entrelazado
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const brand = `${root}design-system/assets/Brand/`;
const icon = logoSvg(VIEW, {
  background: '#ffffff',
  ink: '#000000',
  scale: SCALE,
  stroke: ICON_STROKE,
});
// Favicon: tile blanco redondeado (se ve en pestañas claras y oscuras), trazo grueso para 16 px.
const favicon = logoSvg(64, {
  background: '#ffffff',
  ink: '#000000',
  radius: 14,
  scale: (26 - 2) / REACH,
  stroke: 4,
});
// Las dos versiones del logo con el trazo de la app.
const version = (background, ink) =>
  logoSvg(VIEW, { background, ink, scale: SCALE, stroke: LOGO.strokeWidth });

for (const [path, content] of [
  [`${root}public/icons/icon.svg`, icon],
  [`${root}public/icons/favicon.svg`, favicon],
  [`${brand}icon.svg`, icon],
  [`${brand}favicon.svg`, favicon],
  [`${brand}logo-light.svg`, version('#ffffff', '#000000')],
  [`${brand}logo-dark.svg`, version('#000000', '#ffffff')],
]) {
  writeFileSync(path, content);
  console.log(path.slice(root.length));
}
// La figura entra en la zona segura de un maskable (círculo del 80 %): por eso el
// maskable es la misma imagen.
for (const [name, size] of [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['icon-maskable-512.png', 512],
]) {
  writeFileSync(`${root}public/icons/${name}`, png(size));
  console.log(`public/icons/${name}`);
}
// Solo el logo: el nombre lo pone og:title, así sigue viviendo en brand.ts.
writeFileSync(`${root}public/share.png`, png(1200, 630));
console.log('public/share.png');
