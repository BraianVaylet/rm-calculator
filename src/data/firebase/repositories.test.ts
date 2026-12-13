import { afterEach, describe, expect, it, vi } from 'vitest';
import type { FirebaseServices } from './app';
import { createFirebaseRepositories, isStandaloneDisplay } from './repositories';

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

// 002 plan, decisión 8: el "reset equivalente" de 002 tech §1.4 incluye el tracker.
describe('createFirebaseRepositories: limpiar datos locales vacía el tracker', () => {
  function setup() {
    const services = {
      auth: { currentUser: { uid: 'u1' }, signOut: vi.fn(async () => {}) },
      clearLocalData: vi.fn(async () => {}),
    } as unknown as FirebaseServices;
    const repos = createFirebaseRepositories(services);
    repos.pending.track(new Promise<void>(() => {}));
    return { repos, services };
  }

  // signOut y deleteAccount comparten el mismo clearLocalData de la composición.
  it('tras signOut', async () => {
    const { repos, services } = setup();
    await repos.auth.signOut();
    expect(services.clearLocalData).toHaveBeenCalled();
    expect(repos.pending.count()).toBe(0);
  });
});
