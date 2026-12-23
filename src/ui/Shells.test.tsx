import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { AppLayout } from '../app/AppLayout';
import { ThemeProvider } from '../app/theme';
import { RepositoriesProvider } from '../data/RepositoriesContext';
import { BOX, BRAND } from '../domain/brand';
import { AppError } from '../domain/errors';
import { NotFound } from '../pages/NotFound';
import { fakeRepositories } from '../test/fakes';
import { AppHeader } from './AppHeader';
import { AuthLayout } from './AuthLayout';
import { ButtonLink } from './ButtonLink';
import { PageHeader } from './PageHeader';
import { Screen } from './Screen';
import { Splash } from './Splash';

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

describe('Splash', () => {
  it('anuncia que está cargando (FUN-A3)', () => {
    render(<Splash />);
    expect(screen.getByRole('status', { name: 'Cargando' })).toBeInTheDocument();
  });
});

describe('AuthLayout', () => {
  it('título, subtítulo, contenido y pie, sin header', () => {
    inRouter(
      <AuthLayout title="Iniciá sesión" subtitle={BRAND.tagline} footer={<a href="/x">Creá una</a>}>
        <form aria-label="Entrar" />
      </AuthLayout>,
    );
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

  it('MEJ-A15: logo centrado y el nombre de la app debajo, arriba del título', () => {
    inRouter(
      <AuthLayout title="Iniciá sesión" subtitle={BRAND.tagline}>
        <form aria-label="Entrar" />
      </AuthLayout>,
    );
    const name = screen.getByText(BRAND.name);
    const brand = name.closest('.bv-auth__brand');
    expect(brand).not.toBeNull();
    expect(name).toHaveClass('bv-auth__name');
    // El nombre ya está escrito: el logo no se anuncia dos veces.
    expect(screen.queryByRole('img', { name: BRAND.name })).toBeNull();
    const logo = brand?.querySelector('svg.bv-logo');
    expect(logo).toHaveAttribute('aria-hidden', 'true');
    // Orden: logo, nombre y recién después el título.
    expect(brand?.firstElementChild).toBe(logo);
    const title = screen.getByRole('heading', { level: 1, name: 'Iniciá sesión' });
    expect(brand?.compareDocumentPosition(title)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });
});

describe('AppHeader', () => {
  it('USO-A13: marca que lleva al inicio y acciones en orden: instalar · estadísticas · cuenta (FUN-A2)', () => {
    inRouter(<AppHeader install={<button type="button">Instalar app</button>} />);
    const header = screen.getByRole('banner');
    const brand = within(header).getByRole('link', { name: BRAND.name });
    expect(brand).toHaveAttribute('href', '/');
    expect(brand).toHaveClass('bv-header__brand');

    const actions = header.querySelector('.bv-header__actions');
    const names = [...(actions?.querySelectorAll('button, a') ?? [])].map(
      (el) => el.getAttribute('aria-label') ?? el.textContent,
    );
    // El color y el tema viven en «Tu cuenta».
    expect(names).toEqual(['Instalar app', 'Estadísticas', 'Tu cuenta']);
    expect(within(header).getByRole('link', { name: 'Estadísticas' })).toHaveAttribute(
      'href',
      '/estadisticas',
    );
    expect(within(header).getByRole('link', { name: 'Tu cuenta' })).toHaveAttribute(
      'href',
      '/cuenta',
    );
  });

  it('sin botón de instalar, arranca por «Estadísticas»', () => {
    inRouter(<AppHeader />);
    const actions = screen.getByRole('banner').querySelector('.bv-header__actions');
    expect(actions?.firstElementChild).toHaveAccessibleName('Estadísticas');
  });
});

function renderLayout() {
  const { repositories } = fakeRepositories();
  const router = createMemoryRouter(
    [
      {
        element: <AppLayout />,
        children: [
          {
            path: '/',
            element: (
              <Screen header={<AppHeader />}>
                <h1>Tus ejercicios</h1>
              </Screen>
            ),
          },
          {
            path: '/otra',
            element: (
              <Screen header={<PageHeader title="Otra" back={{ to: '/', label: 'Volver' }} />}>
                <p>contenido</p>
              </Screen>
            ),
          },
        ],
      },
    ],
    { initialEntries: ['/'] },
  );
  render(
    <RepositoriesProvider value={repositories}>
      <ThemeProvider>
        <RouterProvider router={router} />
      </ThemeProvider>
    </RepositoriesProvider>,
  );
  return Object.assign(repositories.pending, { router });
}

function deferred() {
  let resolve!: () => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const SYNC_MESSAGE = 'No pudimos guardar un cambio. Revisá los datos y probá de nuevo.';

describe('AppLayout', () => {
  it('cada pantalla pone su encabezado arriba y su contenido en la columna principal', () => {
    renderLayout();
    expect(screen.getByRole('banner')).toBeInTheDocument();
    const main = screen.getByRole('main');
    expect(main).toHaveClass('bv-main');
    expect(within(main).getByRole('heading', { name: 'Tus ejercicios' })).toBeInTheDocument();
  });

  it('aviso de pendientes arriba de la página hasta que se sincroniza la última (OFF-A4)', async () => {
    const pending = renderLayout();
    const status = screen.getByRole('status');
    expect(status).toBeEmptyDOMElement();
    const first = deferred();
    const second = deferred();
    act(() => {
      pending.track(first.promise);
      pending.track(second.promise);
    });
    expect(status).toHaveTextContent('Cambios sin sincronizar');
    const heading = screen.getByRole('heading', { name: 'Tus ejercicios' });
    expect(status.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await act(async () => first.resolve());
    expect(status).toHaveTextContent('Cambios sin sincronizar');
    await act(async () => second.resolve());
    expect(status).toBeEmptyDOMElement();
  });

  it('un rechazo muestra el banner; «Entendido» lo cierra y otro rechazo lo vuelve a mostrar (OFF-A5)', async () => {
    const pending = renderLayout();
    const first = deferred();
    act(() => pending.track(first.promise));
    await act(async () => first.reject(new AppError('SYNC_FAILED')));
    expect(screen.getByRole('alert')).toHaveTextContent(SYNC_MESSAGE);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();

    await userEvent.click(screen.getByRole('button', { name: 'Entendido' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    const second = deferred();
    act(() => pending.track(second.promise));
    await act(async () => second.reject(new Error('cualquier cosa')));
    expect(screen.getByRole('alert')).toHaveTextContent(SYNC_MESSAGE);
  });

  it('un rechazo sigue a la vista al cambiar de pantalla (OFF-A5)', async () => {
    const pending = renderLayout();
    const first = deferred();
    act(() => pending.track(first.promise));
    await act(async () => first.reject(new AppError('SYNC_FAILED')));
    await act(() => pending.router.navigate('/otra'));
    expect(screen.getByRole('heading', { level: 1, name: 'Otra' })).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent(SYNC_MESSAGE);
  });
});

describe('Logo del box al pie (APA-A14)', () => {
  const logo = () => screen.getByRole('img', { name: BOX.name });

  it.each([
    [
      'una pantalla con sesión',
      <Screen key="s" header={<AppHeader />}>
        <p>Último dato</p>
      </Screen>,
    ],
    [
      'una pantalla sin sesión',
      <AuthLayout key="a" title="Iniciá sesión" footer="Último dato">
        <form />
      </AuthLayout>,
    ],
    ['la de no encontrada', <NotFound key="n" />],
  ])('APA-A14: %s termina con el logo del box', (_name, element) => {
    inRouter(element);
    expect(logo().closest('footer')).toBe(screen.getByRole('main').lastElementChild);
  });

  it('APA-A14: la pantalla que ya lo muestra lo saca del pie', () => {
    inRouter(
      <Screen header={<AppHeader />} boxLogo={false}>
        <p>Último dato</p>
      </Screen>,
    );
    expect(screen.queryByRole('img', { name: BOX.name })).not.toBeInTheDocument();
  });
});
