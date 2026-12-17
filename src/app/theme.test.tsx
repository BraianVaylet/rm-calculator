import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { deriveAccent } from '../domain/accent';
import { ThemeProvider, useTheme } from './theme';

const root = document.documentElement;

function Probe() {
  const { theme, accent, toggle, setAccent } = useTheme();
  return (
    <>
      <output aria-label="estado">{`${theme}/${accent}`}</output>
      <button type="button" onClick={toggle}>
        alternar
      </button>
      <button type="button" onClick={() => setAccent('olive')}>
        olive
      </button>
    </>
  );
}

function renderTheme() {
  return render(
    <ThemeProvider>
      <Probe />
    </ThemeProvider>,
  );
}

function appliedAccent() {
  const s = root.style;
  return {
    accent: s.getPropertyValue('--accent'),
    accentStrong: s.getPropertyValue('--accent-strong'),
    accentInk: s.getPropertyValue('--accent-ink'),
    accentSoft: s.getPropertyValue('--accent-soft'),
    onAccent: s.getPropertyValue('--on-accent'),
  };
}

function themeColor() {
  return document.querySelector('meta[name="theme-color"]')?.getAttribute('content');
}

beforeEach(() => {
  root.removeAttribute('style');
  document.head.innerHTML = '<meta name="theme-color" content="#ffffff">';
});

afterEach(() => {
  root.removeAttribute('data-theme');
  vi.restoreAllMocks();
});

describe('ThemeProvider', () => {
  it('arranca con el tema que ya aplicó theme-init.js y el acento guardado', () => {
    root.dataset.theme = 'dark';
    localStorage.setItem('bv-accent', 'amber');
    renderTheme();
    expect(screen.getByLabelText('estado')).toHaveTextContent('dark/amber');
  });

  it('sin acento guardado (o inválido) arranca en azul', () => {
    root.dataset.theme = 'light';
    localStorage.setItem('bv-accent', 'cyan');
    renderTheme();
    expect(screen.getByLabelText('estado')).toHaveTextContent('light/blue');
  });

  it('montar no guarda nada: sin elección, el tema sigue al sistema (APA-A1)', () => {
    root.dataset.theme = 'dark';
    renderTheme();
    expect(localStorage.getItem('bv-theme')).toBeNull();
    expect(localStorage.getItem('bv-accent')).toBeNull();
  });

  it('alternar cambia la marca de la raíz, la recuerda y sincroniza theme-color (APA-A1, A2)', () => {
    root.dataset.theme = 'light';
    renderTheme();
    act(() => screen.getByRole('button', { name: 'alternar' }).click());
    expect(root.dataset.theme).toBe('dark');
    expect(localStorage.getItem('bv-theme')).toBe('dark');
    expect(themeColor()).toBe('#0a0a0a');
    act(() => screen.getByRole('button', { name: 'alternar' }).click());
    expect(root.dataset.theme).toBe('light');
    expect(localStorage.getItem('bv-theme')).toBe('light');
    expect(themeColor()).toBe('#ffffff');
  });

  it('MEJ-A4: alternar también cambia color-scheme y la barra de estado del iPhone', () => {
    root.dataset.theme = 'light';
    renderTheme();
    const statusBar = () =>
      document
        .querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')
        ?.getAttribute('content');
    act(() => screen.getByRole('button', { name: 'alternar' }).click());
    expect(root.style.colorScheme).toBe('dark');
    expect(statusBar()).toBe('black');
    act(() => screen.getByRole('button', { name: 'alternar' }).click());
    expect(root.style.colorScheme).toBe('light');
    expect(statusBar()).toBe('default');
  });

  it('alternar re-deriva el acento para el tema nuevo', () => {
    root.dataset.theme = 'light';
    localStorage.setItem('bv-accent', 'orange');
    renderTheme();
    act(() => screen.getByRole('button', { name: 'alternar' }).click());
    expect(appliedAccent()).toEqual(deriveAccent('orange', 'dark'));
  });

  it('elegir acento aplica las 5 variables derivadas y lo recuerda (APA-A6)', () => {
    root.dataset.theme = 'dark';
    renderTheme();
    act(() => screen.getByRole('button', { name: 'olive' }).click());
    expect(screen.getByLabelText('estado')).toHaveTextContent('dark/olive');
    expect(appliedAccent()).toEqual(deriveAccent('olive', 'dark'));
    expect(localStorage.getItem('bv-accent')).toBe('olive');
  });

  it('sin almacenamiento disponible sigue funcionando en memoria', () => {
    root.dataset.theme = 'light';
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    renderTheme();
    act(() => screen.getByRole('button', { name: 'alternar' }).click());
    act(() => screen.getByRole('button', { name: 'olive' }).click());
    expect(screen.getByLabelText('estado')).toHaveTextContent('dark/olive');
    expect(root.dataset.theme).toBe('dark');
  });

  it('useTheme fuera del proveedor falla con un mensaje claro', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Probe />)).toThrow(/ThemeProvider/);
  });
});
