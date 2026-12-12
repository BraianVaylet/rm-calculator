import { render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { AppLayout } from '../app/AppLayout';
import { ThemeProvider } from '../app/theme';
import { BRAND } from '../domain/brand';
import { AppHeader } from './AppHeader';
import { AuthLayout } from './AuthLayout';
import { ButtonLink } from './ButtonLink';
import { FullScreenSpinner } from './Spinner';

function inRouter(element: ReactNode, path = '/') {
  const router = createMemoryRouter([{ path: '*', element }], { initialEntries: [path] });
  return render(
    <ThemeProvider>
      <RouterProvider router={router} />
    </ThemeProvider>,
  );
}

describe('ButtonLink', () => {
  it('es un link con el aspecto de Button', () => {
    inRouter(
      <ButtonLink to="/" variant="secondary">
        Ir al inicio
      </ButtonLink>,
    );
    const link = screen.getByRole('link', { name: 'Ir al inicio' });
    expect(link).toHaveAttribute('href', '/');
    expect(link).toHaveClass('bv-button');
    expect(link).toHaveAttribute('data-variant', 'secondary');
  });
});

describe('FullScreenSpinner', () => {
  it('anuncia que está cargando (FUN-A3)', () => {
    render(<FullScreenSpinner />);
    expect(screen.getByRole('status', { name: 'Cargando' })).toBeInTheDocument();
  });
});

describe('AuthLayout', () => {
  it('logo grande, título, subtítulo, contenido y pie, sin header', () => {
    inRouter(
      <AuthLayout title="Iniciá sesión" subtitle={BRAND.tagline} footer={<a href="/x">Creá una</a>}>
        <form aria-label="Entrar" />
      </AuthLayout>,
    );
    expect(screen.getByRole('img', { name: BRAND.name })).toHaveClass('bv-logo--lg');
    expect(screen.getByRole('heading', { level: 1, name: 'Iniciá sesión' })).toHaveClass(
      'bv-auth__title',
    );
    expect(screen.getByText(BRAND.tagline)).toHaveClass('bv-auth__subtitle');
    expect(screen.getByRole('form', { name: 'Entrar' })).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Creá una' }).closest('.bv-auth__footer'),
    ).not.toBeNull();
    expect(screen.queryByRole('banner')).toBeNull();
  });
});

describe('AppHeader', () => {
  it('marca que lleva al inicio y acciones en orden: instalar · color · tema · cuenta (FUN-A2)', () => {
    inRouter(<AppHeader install={<button type="button">Instalar app</button>} />);
    const header = screen.getByRole('banner');
    const brand = within(header).getByRole('link', { name: BRAND.name });
    expect(brand).toHaveAttribute('href', '/');
    expect(brand).toHaveClass('bv-header__brand');

    const actions = header.querySelector('.bv-header__actions');
    const names = [...(actions?.querySelectorAll('button, a') ?? [])].map(
      (el) => el.getAttribute('aria-label') ?? el.textContent,
    );
    expect(names).toEqual([
      'Instalar app',
      'Cambiar color de la app',
      'Usar tema oscuro',
      'Tu cuenta',
    ]);
    expect(within(header).getByRole('link', { name: 'Tu cuenta' })).toHaveAttribute(
      'href',
      '/cuenta',
    );
  });

  it('sin botón de instalar, arranca por el color', () => {
    inRouter(<AppHeader />);
    const actions = screen.getByRole('banner').querySelector('.bv-header__actions');
    expect(actions?.firstElementChild?.querySelector('button')).toHaveAccessibleName(
      'Cambiar color de la app',
    );
  });
});

describe('AppLayout', () => {
  it('header arriba y la página en la columna principal', () => {
    const router = createMemoryRouter(
      [{ element: <AppLayout />, children: [{ path: '/', element: <h1>Tus ejercicios</h1> }] }],
      { initialEntries: ['/'] },
    );
    render(
      <ThemeProvider>
        <RouterProvider router={router} />
      </ThemeProvider>,
    );
    expect(screen.getByRole('banner')).toBeInTheDocument();
    const main = screen.getByRole('main');
    expect(main).toHaveClass('bv-main');
    expect(within(main).getByRole('heading', { name: 'Tus ejercicios' })).toBeInTheDocument();
  });
});
