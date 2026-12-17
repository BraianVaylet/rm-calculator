// Íconos de la app instalada (MEJ-A3): mancuerna negra sobre fondo blanco.
// Genera public/icons/icon.svg y los PNG del manifest sin dependencias: la figura
// son cápsulas (trazos con punta redonda), así que cada píxel se pinta con su
// distancia a la figura (antialias analítico). Uso: `node scripts/generate-icons.mjs`.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';

const root = fileURLToPath(new URL('..', import.meta.url));
const VIEW = 512;

/** Trazos de la mancuerna en el viewBox de 512: [x1, y1, x2, y2, grosor]. */
const STROKES = [
  [168, 256, 344, 256, 30], // barra
  [168, 156, 168, 356, 38], // discos grandes
  [344, 156, 344, 356, 38],
  [110, 206, 110, 306, 38], // discos chicos
  [402, 206, 402, 306, 38],
];

function svg() {
  const path = (strokes) =>
    strokes.map(([x1, y1, x2, y2]) => `M${x1} ${y1} L${x2} ${y2}`).join(' ');
  const line = (strokes, width) =>
    `  <path d="${path(strokes)}" fill="none" stroke="#000000" stroke-width="${width}" stroke-linecap="round"></path>`;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW} ${VIEW}" role="img" aria-label="RM-DQ">`,
    '  <title>RM-DQ</title>',
    `  <rect width="${VIEW}" height="${VIEW}" fill="#ffffff"></rect>`,
    line(STROKES.slice(0, 1), 30),
    line(STROKES.slice(1), 38),
    '</svg>',
    '',
  ].join('\n');
}

/** Distancia del punto al segmento menos el radio: < 0 adentro del trazo. */
function capsule(px, py, [x1, y1, x2, y2, width]) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy)) - width / 2;
}

function png(size) {
  const scale = VIEW / size;
  const stride = size * 3 + 1;
  const raw = Buffer.alloc(stride * size);
  for (let y = 0; y < size; y++) {
    raw[y * stride] = 0; // filtro None
    for (let x = 0; x < size; x++) {
      // Centro del píxel en coordenadas del viewBox; distancia en píxeles de salida.
      const px = (x + 0.5) * scale;
      const py = (y + 0.5) * scale;
      const distance = Math.min(...STROKES.map((s) => capsule(px, py, s))) / scale;
      const ink = Math.max(0, Math.min(1, 0.5 - distance));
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
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr.set([8, 2, 0, 0, 0], 8); // 8 bits, RGB, sin entrelazado
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

writeFileSync(`${root}public/icons/icon.svg`, svg());
// La figura entra en la zona segura de un maskable (círculo del 80 %): el punto más
// lejano del centro está a 193 de 204,8. Por eso el maskable es la misma imagen.
for (const [name, size] of [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['icon-maskable-512.png', 512],
]) {
  writeFileSync(`${root}public/icons/${name}`, png(size));
  console.log(`public/icons/${name}`);
}
