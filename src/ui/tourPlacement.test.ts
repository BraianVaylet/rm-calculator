import { describe, expect, it } from 'vitest';
import { placeBubble, TOUR_GAP, TOUR_MARGIN } from './tourPlacement';

// COM-A17: dónde va el globo del tutorial.

const viewport = { width: 320, height: 568 };
const bubble = { width: 280, height: 150 };
const rect = (left: number, top: number, width: number, height: number) => ({
  left,
  top,
  width,
  height,
});

describe('placeBubble (COM-A17)', () => {
  it('va debajo de la parte señalada, centrado en ella', () => {
    const place = placeBubble(rect(16, 70, 288, 110), bubble, viewport);
    expect(place).toMatchObject({ side: 'below', top: 180 + TOUR_GAP, left: 20 });
    expect(place.arrow).toBe(140);
  });

  it('si abajo no entra, va arriba', () => {
    expect(placeBubble(rect(16, 500, 288, 48), bubble, viewport)).toMatchObject({
      side: 'above',
      top: 500 - TOUR_GAP - bubble.height,
    });
  });

  it('si no entra ni abajo ni arriba, va pegado al borde de abajo, encima de la parte', () => {
    expect(placeBubble(rect(16, 70, 288, 460), bubble, viewport)).toMatchObject({
      side: 'over',
      top: viewport.height - TOUR_MARGIN - bubble.height,
    });
  });

  it('sin parte que señalar (se fue de la página) va abajo', () => {
    expect(placeBubble(null, bubble, viewport)).toMatchObject({ side: 'over', left: 20 });
  });

  it.each([
    ['contra el borde derecho', rect(268, 6, 44, 44)],
    ['contra el borde izquierdo', rect(4, 6, 44, 44)],
  ])('%s: el globo queda dentro y la flecha apunta a la parte', (_case, target) => {
    const { left, arrow } = placeBubble(target, bubble, viewport);
    expect(left).toBeGreaterThanOrEqual(TOUR_MARGIN);
    expect(left + bubble.width).toBeLessThanOrEqual(viewport.width - TOUR_MARGIN);
    const point = left + arrow;
    expect(point).toBeGreaterThan(target.left);
    expect(point).toBeLessThan(target.left + target.width);
  });

  it('un globo más alto que la pantalla empieza a la vista', () => {
    const tall = { width: 280, height: 700 };
    expect(placeBubble(rect(16, 70, 288, 110), tall, viewport).top).toBe(TOUR_MARGIN);
  });
});
