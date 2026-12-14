// Piezas puras del aviso de versión (APA-A11, 007 tech §5.1). Port de
// `progresoDeActualizacion` de bv-bahia-archers-league.
//
// El progreso es simulado; la instalación no. `needRefresh` se enciende cuando el
// service worker nuevo ya se descargó y quedó en `waiting`: activarlo y recargar
// dura menos de un segundo, poco para entender que pasó algo. La barra da ese tiempo.

/** Lo que tarda la barra en llenarse. Menos de 2 s no se lee; más de 4 s ya es esperar. */
export const INSTALL_DURATION_MS = 2500;

/** Cada cuánto se recalcula el progreso. La transición CSS suaviza los saltos. */
export const PROGRESS_STEP_MS = 100;

/** Espera de la recarga antes de darla por fallida. */
export const RELOAD_TIMEOUT_MS = 8000;

/** Cuánto queda a la vista «App actualizada.» después de recargar. */
export const CONFIRMATION_MS = 5000;

const MARK_KEY = 'bv-update-from';

/**
 * Porcentaje entero 0..100 a los `ms` de tocar «Actualizar». Ease-out cúbica:
 * arranca rápido (el toque tuvo efecto) y frena al final. `floor` y no `round`:
 * el 100 sale solo a los 2500 ms, que es cuando se pide la recarga.
 */
export function simulatedProgress(ms: number): number {
  if (ms >= INSTALL_DURATION_MS) return 100;
  const t = Math.max(ms / INSTALL_DURATION_MS, 0);
  return Math.floor((1 - (1 - t) ** 3) * 100);
}

/**
 * Huella de la versión: el `src` del script de entrada, que Vite firma con un hash
 * (`/assets/index-a1b2.js`). El atributo tal cual, no `script.src`, que sale
 * absoluto y cambiaría con el origen aunque la versión fuera la misma.
 */
export function versionFingerprint(doc: Document = document): string {
  return doc.querySelector('script[type="module"][src]')?.getAttribute('src') ?? '';
}

/** Antes de recargar. `sessionStorage` sobrevive a la recarga de la misma pestaña. */
export function saveUpdateMark(fingerprint: string): void {
  try {
    sessionStorage.setItem(MARK_KEY, fingerprint);
  } catch {
    // Sin almacenamiento la actualización sigue; solo se pierde el «App actualizada.».
  }
}

/** Lee la marca y la borra: la confirmación sale una sola vez. */
export function takeUpdateMark(): string | null {
  try {
    const mark = sessionStorage.getItem(MARK_KEY);
    sessionStorage.removeItem(MARK_KEY);
    return mark;
  } catch {
    return null;
  }
}
