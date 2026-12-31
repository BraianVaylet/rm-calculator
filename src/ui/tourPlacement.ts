/** Entre el globo y lo que señala: ahí va la flecha. */
export const TOUR_GAP = 14;
/** Entre el globo y el borde de la pantalla. */
export const TOUR_MARGIN = 12;
/** La flecha no llega a las esquinas redondeadas del globo. */
const ARROW_INSET = 20;

export type Size = { width: number; height: number };
export type Rect = Size & { left: number; top: number };
export type Placement = {
  /** `over`: no entra al lado y va encima de la parte, sin flecha. */
  side: 'below' | 'above' | 'over';
  left: number;
  top: number;
  /** Dónde va la flecha, desde la izquierda del globo. */
  arrow: number;
};

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));

/**
 * Lugar del globo del tutorial (COM-A17): debajo de la parte; si no entra, arriba; si tampoco,
 * pegado abajo. A mano y no con anchor positioning de CSS, que falta en Firefox y en iPhones de
 * uso común.
 */
export function placeBubble(target: Rect | null, bubble: Size, viewport: Size): Placement {
  const center = target ? target.left + target.width / 2 : viewport.width / 2;
  const left = clamp(
    center - bubble.width / 2,
    TOUR_MARGIN,
    Math.max(TOUR_MARGIN, viewport.width - TOUR_MARGIN - bubble.width),
  );
  const arrow = clamp(center - left, ARROW_INSET, bubble.width - ARROW_INSET);
  const lowest = viewport.height - TOUR_MARGIN - bubble.height;
  if (target) {
    const below = target.top + target.height + TOUR_GAP;
    if (below <= lowest) return { side: 'below', left, top: below, arrow };
    const above = target.top - TOUR_GAP - bubble.height;
    if (above >= TOUR_MARGIN) return { side: 'above', left, top: above, arrow };
  }
  return { side: 'over', left, top: Math.max(TOUR_MARGIN, lowest), arrow };
}
