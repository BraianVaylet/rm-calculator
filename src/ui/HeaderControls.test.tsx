import { fireEvent, render, screen } from '@testing-library/react';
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
  it('en claro ofrece la luna, en oscuro el sol, y recuerda la elección (APA-A1)', async () => {
    withTheme(<ThemeToggle />);
    const toDark = screen.getByRole('button', { name: 'Usar tema oscuro' });
    expect(toDark).toHaveClass('bv-icon-button');
    await userEvent.click(toDark);
    expect(root.dataset.theme).toBe('dark');
    expect(localStorage.getItem('bv-theme')).toBe('dark');
    await userEvent.click(screen.getByRole('button', { name: 'Usar tema claro' }));
    expect(root.dataset.theme).toBe('light');
  });
});

describe('AccentPicker', () => {
  function trigger() {
    return screen.getByRole('button', { name: 'Cambiar color de la app' });
  }

  it('el botón de paleta abre «Color de la app» con las 5 opciones, la actual marcada (APA-A4)', async () => {
    withTheme(<AccentPicker />);
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('group', { name: 'Color de la app' })).toBeNull();

    await userEvent.click(trigger());
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    const group = screen.getByRole('group', { name: 'Color de la app' });
    expect(trigger()).toHaveAttribute('aria-controls', group.id);
    expect(screen.getByText('Color de la app')).toBeVisible();

    const swatches = screen
      .getAllByRole('button', { pressed: false })
      .concat(screen.getAllByRole('button', { pressed: true }));
    expect(swatches.map((s) => s.getAttribute('aria-label')).sort()).toEqual(
      ['Azul', 'Celeste', 'Oliva', 'Ámbar', 'Naranja'].sort(),
    );
    expect(screen.getByRole('button', { name: 'Azul' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Azul' })).toHaveFocus();
  });

  it('elegir aplica el color, lo marca, cierra y devuelve el foco al botón (APA-A4, A6)', async () => {
    withTheme(<AccentPicker />);
    await userEvent.click(trigger());
    await userEvent.click(screen.getByRole('button', { name: 'Celeste' }));
    expect(localStorage.getItem('bv-accent')).toBe('sky');
    expect(root.style.getPropertyValue('--accent')).toBe('#86bbd8');
    expect(screen.queryByRole('group', { name: 'Color de la app' })).toBeNull();
    expect(trigger()).toHaveFocus();

    await userEvent.click(trigger());
    expect(screen.getByRole('button', { name: 'Celeste' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Azul' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('Escape cierra y devuelve el foco al botón (APA-A5)', async () => {
    withTheme(<AccentPicker />);
    await userEvent.click(trigger());
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('group', { name: 'Color de la app' })).toBeNull();
    expect(trigger()).toHaveFocus();
  });

  it('tocar afuera cierra; tocar adentro no (APA-A5)', async () => {
    withTheme(
      <>
        <p>afuera</p>
        <AccentPicker />
      </>,
    );
    await userEvent.click(trigger());
    fireEvent.mouseDown(screen.getByText('Color de la app'));
    expect(screen.getByRole('group', { name: 'Color de la app' })).toBeInTheDocument();
    fireEvent.mouseDown(screen.getByText('afuera'));
    expect(screen.queryByRole('group', { name: 'Color de la app' })).toBeNull();
  });

  it('el botón de paleta alterna: con el menú abierto, lo cierra', async () => {
    withTheme(<AccentPicker />);
    await userEvent.click(trigger());
    await userEvent.click(trigger());
    expect(screen.queryByRole('group', { name: 'Color de la app' })).toBeNull();
  });

  it('cerrado no deja escuchas colgando en el documento', async () => {
    withTheme(
      <>
        <p>afuera</p>
        <AccentPicker />
      </>,
    );
    await userEvent.click(trigger());
    await userEvent.keyboard('{Escape}');
    // Un mousedown afuera con el menú cerrado no debe reabrir ni romper nada.
    fireEvent.mouseDown(screen.getByText('afuera'));
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });
});
