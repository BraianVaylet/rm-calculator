// QR de «Compartir la app» (USO-A21): escribe src/ui/appQr.ts con la dirección pública de
// `BRAND.url`. Es fija, así que el dibujo se genera una vez: no suma peso a la app, anda sin
// señal y no pasa por servicios de terceros. Uso: `node scripts/generate-qr.mjs` cada vez que
// cambie la dirección (src/ui/appQr.test.ts falla si no se corrió).
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { qrDrawing } from '../src/build/qrDrawing.ts';
import { BRAND } from '../src/domain/brand.ts';

const { address, viewBox, path } = qrDrawing(BRAND.url);
const target = 'src/ui/appQr.ts';
writeFileSync(
  fileURLToPath(new URL(`../${target}`, import.meta.url)),
  `// Generado por scripts/generate-qr.mjs desde BRAND.url. No se edita a mano.
export const APP_QR = {
  address: '${address}',
  viewBox: '${viewBox}',
  path: '${path}',
} as const;
`,
);
console.log(target);
