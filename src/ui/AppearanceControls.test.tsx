import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ThemeProvider } from '../app/theme';
import { AccentPicker } from './AccentPicker';
import { ThemeToggle } from './ThemeToggle';

const root = document.documentElement;

function withTheme(ui: ReactNode) {
  return render(<ThemeProvider>{ui}</ThemeProvider>);
}

beforeEach(() => {
  root.dataset.theme = 'light';
  root.removeAttribute('style');
});

afterEach(() => {
  root.removeAttribute('data-theme');
});

describe('ThemeToggle', () => {
  it('en claro ofrece el oscuro, en oscuro el claro, y recuerda la elección (APA-A1)', async () => {
    withTheme(<ThemeToggle />);
    await userEvent.click(screen.getByRole('button', { name: 'Usar tema oscuro' }));
    expect(root.dataset.theme).toBe('dark');
    expect(localStorage.getItem('bv-theme')).toBe('dark');
    await userEvent.click(screen.getByRole('button', { name: 'Usar tema claro' }));
    expect(root.dataset.theme).toBe('light');
  });
});

describe('AccentPicker', () => {
  const swatch = (name: string) => screen.getByRole('button', { name });

  it('las 6 opciones están a la vista, sin menú, con la actual marcada (APA-A4, A5)', () => {
    withTheme(<AccentPicker />);
    const group = screen.getByRole('group', { name: 'Color de la app' });
    const names = within(group)
      .getAllByRole('button')
      .map((option) => option.getAttribute('aria-label'));
    expect(names).toEqual(['Azul', 'Celeste', 'Oliva', 'Ámbar', 'Naranja', 'Magenta']);
    expect(swatch('Azul')).toHaveAttribute('aria-pressed', 'true');
    expect(within(group).getAllByRole('button', { pressed: true })).toHaveLength(1);
  });

  it('elegir aplica el color, lo marca y lo recuerda; las opciones siguen a la vista (APA-A4, A6)', async () => {
    withTheme(<AccentPicker />);
    await userEvent.click(swatch('Celeste'));
    expect(localStorage.getItem('bv-accent')).toBe('sky');
    expect(root.style.getPropertyValue('--accent')).toBe('#86bbd8');
    expect(swatch('Celeste')).toHaveAttribute('aria-pressed', 'true');
    expect(swatch('Celeste')).toHaveFocus();
    expect(swatch('Azul')).toHaveAttribute('aria-pressed', 'false');
  });
});
