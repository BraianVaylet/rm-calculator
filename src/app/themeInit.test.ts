import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import script from '../../public/theme-init.js?raw';
import { ACCENTS, deriveAccent, type Theme } from '../domain/accent';

// public/theme-init.js corre antes del bundle y duplica la matemática del
// acento a propósito (spec 007 tech §2). Este test es la paridad entre ambos.

const root = document.documentElement;

function runScript() {
  new Function(script)();
}

function setSystemTheme(theme: Theme) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: query === '(prefers-color-scheme: dark)' && theme === 'dark',
      media: query,
    })),
  );
}

function appliedAccent() {
  const style = root.style;
  return {
    accent: style.getPropertyValue('--accent'),
    accentStrong: style.getPropertyValue('--accent-strong'),
    accentInk: style.getPropertyValue('--accent-ink'),
    accentSoft: style.getPropertyValue('--accent-soft'),
    onAccent: style.getPropertyValue('--on-accent'),
  };
}

beforeEach(() => {
  root.removeAttribute('data-theme');
  root.removeAttribute('style');
  document.head.innerHTML = '<meta name="theme-color" content="#123456">';
  setSystemTheme('light');
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// FUN-A8: el tema se aplica antes del bundle, sin parpadeo (lo visual es manual).
describe('theme-init.js', () => {
  it('trae contenido (guarda contra un import vacío)', () => {
    expect(script.length).toBeGreaterThan(500);
  });

  describe.each(ACCENTS.map((a) => a.id))('acento %s', (id) => {
    it.each(['light', 'dark'] as const)(
      'aplica las 5 variables iguales a deriveAccent en %s',
      (theme) => {
        localStorage.setItem('bv-theme', theme);
        localStorage.setItem('bv-accent', id);
        runScript();
        expect(appliedAccent()).toEqual(deriveAccent(id, theme));
      },
    );
  });

  it('sin preferencia guardada sigue al sistema (APA-A1)', () => {
    setSystemTheme('dark');
    runScript();
    expect(root.dataset.theme).toBe('dark');
  });

  it('la preferencia guardada manda sobre el sistema', () => {
    setSystemTheme('dark');
    localStorage.setItem('bv-theme', 'light');
    runScript();
    expect(root.dataset.theme).toBe('light');
  });

  it('sincroniza theme-color con el base del tema (APA-A2)', () => {
    localStorage.setItem('bv-theme', 'dark');
    runScript();
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe(
      '#0a0a0a',
    );
    localStorage.setItem('bv-theme', 'light');
    runScript();
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe(
      '#ffffff',
    );
  });

  it('MEJ-A4: color-scheme y barra de estado del iPhone según el tema guardado', () => {
    const statusBar = () =>
      document
        .querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')
        ?.getAttribute('content');
    localStorage.setItem('bv-theme', 'dark');
    runScript();
    expect(root.style.colorScheme).toBe('dark');
    expect(statusBar()).toBe('black');
    localStorage.setItem('bv-theme', 'light');
    runScript();
    expect(root.style.colorScheme).toBe('light');
    expect(statusBar()).toBe('default');
    // Una sola meta aunque el script corra dos veces.
    expect(
      document.querySelectorAll('meta[name="apple-mobile-web-app-status-bar-style"]'),
    ).toHaveLength(1);
  });

  it.each(['blue', 'BLUE', ''])('un acento guardado inválido (%s) cae en azul', (value) => {
    localStorage.setItem('bv-theme', 'light');
    localStorage.setItem('bv-accent', value);
    runScript();
    expect(appliedAccent()).toEqual(deriveAccent('blue', 'light'));
  });

  it('sin almacenamiento disponible usa claro y azul sin romper', () => {
    setSystemTheme('dark');
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    expect(runScript).not.toThrow();
    expect(root.dataset.theme).toBe('light');
    expect(appliedAccent()).toEqual(deriveAccent('blue', 'light'));
  });
});
