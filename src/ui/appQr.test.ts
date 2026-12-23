import { describe, expect, it } from 'vitest';
import { qrDrawing } from '../build/qrDrawing';
import { BRAND } from '../domain/brand';
import { APP_QR } from './appQr';

// El QR se genera una vez y queda en el repo (plan 015, decisión 12): si cambia la dirección
// de la app y nadie corre `node scripts/generate-qr.mjs`, el QR lleva a cualquier lado.
describe('QR de la app (USO-A21)', () => {
  it('USO-A21: lleva la dirección pública y el dibujo es el de esa dirección', () => {
    expect(APP_QR.address).toBe(BRAND.url);
    expect(APP_QR).toEqual(qrDrawing(BRAND.url));
  });

  it('USO-A21: deja el margen blanco de 4 módulos que piden los lectores', () => {
    const [, , side] = APP_QR.viewBox.split(' ').map(Number);
    const xs = [...APP_QR.path.matchAll(/M(\d+) (\d+)h(\d+)/g)].map((m) => [
      Number(m[1]),
      Number(m[1]) + Number(m[3]),
      Number(m[2]),
    ]);
    expect(Math.min(...xs.map(([from = 0]) => from))).toBe(4);
    expect(Math.min(...xs.map(([, , y = 0]) => y))).toBe(4);
    expect(Math.max(...xs.map(([, to = 0]) => to))).toBe((side ?? 0) - 4);
    expect(Math.max(...xs.map(([, , y = 0]) => y))).toBe((side ?? 0) - 5);
  });
});
