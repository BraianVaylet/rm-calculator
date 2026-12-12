import { afterEach, describe, expect, it, vi } from 'vitest';
import { isStandaloneDisplay } from './repositories';

const matchMediaReturning = (matches: boolean) =>
  vi.fn((query: string) => ({ matches, media: query }) as MediaQueryList);

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('isStandaloneDisplay (001 spec: Google por redirect en la app instalada)', () => {
  it('true con display-mode standalone', () => {
    vi.stubGlobal('matchMedia', matchMediaReturning(true));
    expect(isStandaloneDisplay()).toBe(true);
    expect(window.matchMedia).toHaveBeenCalledWith('(display-mode: standalone)');
  });

  it('true en Safari de iOS instalado (navigator.standalone)', () => {
    vi.stubGlobal('matchMedia', matchMediaReturning(false));
    vi.stubGlobal('navigator', { ...navigator, standalone: true });
    expect(isStandaloneDisplay()).toBe(true);
  });

  it('false en una pestaña del navegador', () => {
    vi.stubGlobal('matchMedia', matchMediaReturning(false));
    expect(isStandaloneDisplay()).toBe(false);
  });
});
