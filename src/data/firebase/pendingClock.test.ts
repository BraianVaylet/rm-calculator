import { describe, expect, it } from 'vitest';
import { createPendingClock } from './pendingClock';

// createdAt de un documento → ms (004 tech §2: un timestamp del servidor que
// todavía no llegó cuenta como "ahora").
const ts = (ms: number) => ({ toMillis: () => ms });

function fakeNow(start: number) {
  let t = start;
  return { now: () => t, advance: (ms: number) => (t += ms) };
}

describe('createPendingClock', () => {
  it('un timestamp confirmado se usa tal cual', () => {
    const clock = createPendingClock(() => 999);
    expect(clock.resolve('a', ts(1234))).toBe(1234);
  });

  it('pendiente y escrito por esta app: la hora que se recordó al escribir', () => {
    const time = fakeNow(5000);
    const clock = createPendingClock(time.now);
    clock.remember('a', 4321);
    time.advance(100);
    expect(clock.resolve('a', null)).toBe(4321);
  });

  it('pendiente y desconocido: la primera vez que se ve, fija entre lecturas', () => {
    const time = fakeNow(5000);
    const clock = createPendingClock(time.now);
    expect(clock.resolve('b', null)).toBe(5000);
    time.advance(250);
    expect(clock.resolve('b', null)).toBe(5000);
  });

  it('al confirmarse se olvida la hora local', () => {
    const time = fakeNow(5000);
    const clock = createPendingClock(time.now);
    clock.remember('a', 4321);
    expect(clock.resolve('a', ts(4400))).toBe(4400);
    time.advance(1000);
    // Si volviera a estar pendiente (no debería), arranca de nuevo con "ahora".
    expect(clock.resolve('a', null)).toBe(6000);
  });
});
