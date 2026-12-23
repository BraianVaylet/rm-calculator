import qrcode from 'qrcode-generator';

export type QrDrawing = {
  /** Lo que codifica: el test lo compara con la dirección de la app. */
  address: string;
  viewBox: string;
  /** Módulos oscuros, uno por unidad del viewBox: un tramo horizontal por `M…h…v1h-…z`. */
  path: string;
};

/** Margen blanco del estándar, en módulos: sin él muchos lectores no encuentran el código. */
const QUIET_ZONE = 4;

/**
 * QR de un texto como `path` de SVG. Lo usa `scripts/generate-qr.mjs`; no entra en el
 * bundle. Corrección Q (25 %): se lee aunque la pantalla tenga un reflejo o una rajadura.
 */
export function qrDrawing(address: string): QrDrawing {
  const qr = qrcode(0, 'Q');
  qr.addData(address);
  qr.make();
  const count = qr.getModuleCount();
  const side = count + QUIET_ZONE * 2;
  let path = '';
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (!qr.isDark(row, col)) continue;
      const start = col;
      while (col + 1 < count && qr.isDark(row, col + 1)) col++;
      const width = col - start + 1;
      path += `M${start + QUIET_ZONE} ${row + QUIET_ZONE}h${width}v1h-${width}z`;
    }
  }
  return { address, viewBox: `0 0 ${side} ${side}`, path };
}
