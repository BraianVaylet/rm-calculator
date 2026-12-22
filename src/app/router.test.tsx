import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest';
import { RepositoriesProvider } from '../data/RepositoriesContext';
import { FakeAuthService, fakeRepositories, makeUser } from '../test/fakes';
import { safeRedirect } from './guards';
import { routes } from './router';
import { SessionProvider } from './session';
import { ThemeProvider } from './theme';

function renderAt(
  path: string,
  auth: FakeAuthService,
  prepare: (backend: ReturnType<typeof fakeRepositories>['backend']) => void = () => {},
) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const { repositories, backend } = fakeRepositories(auth);
  prepare(backend);
  render(
    <RepositoriesProvider value={repositories}>
      <SessionProvider>
        <ThemeProvider>
          <RouterProvider router={router} />
        </ThemeProvider>
      </SessionProvider>
    </RepositoriesProvider>,
  );
  return router;
}

const at = (router: ReturnType<typeof renderAt>) =>
  router.state.location.pathname + router.state.location.search;

describe('mientras se resuelve la sesión (FUN-A3)', () => {
  it.each(['/', '/exercises/abc', '/login', '/cuenta'])(
    '%s muestra solo el spinner de pantalla completa',
    (path) => {
      const router = renderAt(path, new FakeAuthService());
      expect(screen.getByRole('status', { name: 'Cargando' })).toBeInTheDocument();
      expect(screen.queryByRole('heading')).toBeNull();
      expect(screen.queryByRole('banner')).toBeNull();
      expect(at(router)).toBe(path);
    },
  );
});

describe('rutas privadas sin sesión (FUN-A4)', () => {
  it.each([
    '/',
    '/exercises/new',
    '/exercises/abc',
    '/exercises/abc/edit',
    '/cuenta',
    '/estadisticas',
  ])('%s redirige a /login', (path) => {
    const router = renderAt(path, new FakeAuthService(null));
    expect(at(router)).toBe('/login');
  });

  it('tras iniciar sesión vuelve al destino recordado, con su query', async () => {
    const auth = new FakeAuthService();
    const router = renderAt('/exercises/abc?tab=historial', auth);
    act(() => auth.emit(null));
    expect(at(router)).toBe('/login');
    act(() => auth.emit(makeUser()));
    await waitFor(() => expect(at(router)).toBe('/exercises/abc?tab=historial'));
    expect(await screen.findByRole('banner')).toBeInTheDocument();
  });

  it('sin destino recordado, tras iniciar sesión va a /', async () => {
    const auth = new FakeAuthService(null);
    const router = renderAt('/login', auth);
    act(() => auth.emit(makeUser()));
    await waitFor(() => expect(at(router)).toBe('/'));
  });

  it('cerrar sesión estando adentro lleva a /login', () => {
    const auth = new FakeAuthService(makeUser());
    const router = renderAt('/cuenta', auth);
    act(() => auth.emit(null));
    expect(at(router)).toBe('/login');
  });
});

describe('código de acceso (spec 016)', () => {
  it.each(['/', '/exercises/abc', '/cuenta', '/estadisticas', '/cuenta/codigo'])(
    'ACC-A2: %s pide el código a quien no lo cargó',
    async (path) => {
      const router = renderAt(path, new FakeAuthService(makeUser()), (backend) => {
        void backend.access.publish({ code: 'BOX234', message: null });
      });
      expect(
        await screen.findByRole('heading', { level: 1, name: 'Código de acceso' }),
      ).toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: 'Código' })).toBeInTheDocument();
      expect(at(router)).toBe(path);
    },
  );
});

describe('rutas de auth con sesión (FUN-A5)', () => {
  it.each(['/login', '/register', '/recover'])('%s redirige a /', async (path) => {
    const router = renderAt(path, new FakeAuthService(makeUser()));
    await waitFor(() => expect(at(router)).toBe('/'));
  });

  it('con sesión, una ruta privada muestra el header de la app (FUN-A2)', async () => {
    renderAt('/', new FakeAuthService(makeUser()));
    expect(await screen.findByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveClass('bv-main');
  });
});

describe('un encabezado por pantalla (USO-A14)', () => {
  it.each([
    ['/', 'Tus ejercicios', null],
    ['/exercises/new', 'Nuevo ejercicio', 'Volver a Ejercicios'],
    ['/exercises/back-sq', 'Back SQ', 'Volver a Ejercicios'],
    ['/exercises/no-existe', 'Ejercicio', 'Volver a Ejercicios'],
    ['/exercises/no-existe/edit', 'Editar ejercicio', 'Volver al ejercicio'],
    ['/cuenta', 'Tu cuenta', 'Volver a Ejercicios'],
    ['/estadisticas', 'Estadísticas', 'Volver a Ejercicios'],
  ])('USO-A14: %s tiene un solo h1, «%s», y vuelve con «%s»', async (path, title, back) => {
    renderAt(path, new FakeAuthService(makeUser()), (backend) =>
      backend.putCatalogItem({
        id: 'back-sq',
        name: 'Back SQ',
        gimnastico: false,
        observacion: null,
        deleted: false,
      }),
    );
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeVisible();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    const header = screen.getByRole('banner');
    expect(screen.getAllByRole('main')).toHaveLength(1);
    if (back) expect(within(header).getByRole('link', { name: back })).toBeVisible();
    else expect(within(header).queryByRole('link', { name: /^Volver/ })).toBeNull();
  });
});

describe('volver al inicio como estaba (USO-A17)', () => {
  const putCatalog = (backend: ReturnType<typeof fakeRepositories>['backend']) => {
    for (const [id, name] of [
      ['back-sq', 'Back SQ'],
      ['front-sq', 'Front SQ'],
      ['snatch', 'Snatch'],
    ] as const) {
      backend.putCatalogItem({ id, name, gimnastico: false, observacion: null, deleted: false });
    }
  };
  const search = () => screen.findByRole('searchbox', { name: 'Buscar ejercicio' });
  let scrollTo: MockInstance<typeof window.scrollTo>;
  const setScroll = (y: number) =>
    Object.defineProperty(window, 'scrollY', { value: y, configurable: true, writable: true });

  beforeEach(() => {
    scrollTo = vi.spyOn(window, 'scrollTo');
    setScroll(0);
    return () => setScroll(0);
  });

  it.each([
    [
      '«‹»',
      (_: ReturnType<typeof renderAt>, user: ReturnType<typeof userEvent.setup>) =>
        user.click(screen.getByRole('link', { name: 'Volver a Ejercicios' })),
    ],
    [
      'el atrás del celular',
      (router: ReturnType<typeof renderAt>) => act(() => router.navigate(-1)),
    ],
  ])(
    'con %s: la misma búsqueda y la misma posición; el ejercicio abre arriba',
    async (_, goBack) => {
      const user = userEvent.setup();
      const router = renderAt('/', new FakeAuthService(makeUser()), putCatalog);
      await user.type(await search(), 'sq');
      setScroll(320);
      await user.click(screen.getByRole('link', { name: /Front SQ/ }));
      await screen.findByRole('heading', { level: 1, name: 'Front SQ' });
      expect(scrollTo).toHaveBeenLastCalledWith(0, 0);

      setScroll(0);
      await goBack(router, user);
      expect(await search()).toHaveValue('sq');
      expect(screen.queryByRole('link', { name: /Snatch/ })).toBeNull();
      expect(scrollTo).toHaveBeenLastCalledWith(0, 320);
    },
  );

  it('cerrar sesión olvida la búsqueda y la posición', async () => {
    const user = userEvent.setup();
    const auth = new FakeAuthService(makeUser());
    const router = renderAt('/', auth, putCatalog);
    await user.type(await search(), 'sq');
    setScroll(320);
    await act(() => router.navigate('/cuenta'));
    await act(async () => auth.emit(null));
    await waitFor(() => expect(at(router)).toBe('/login'));
    setScroll(0);
    scrollTo.mockClear();
    await act(async () => auth.emit(makeUser()));
    await act(() => router.navigate('/'));
    expect(await search()).toHaveValue('');
    expect(scrollTo).not.toHaveBeenCalledWith(0, 320);
  });
});

describe('pantallas de identidad (FE-1)', () => {
  it.each([
    ['/login', 'Iniciá sesión'],
    ['/register', 'Creá tu cuenta'],
    ['/recover', 'Recuperá tu contraseña'],
  ])('%s monta la pantalla real', async (path, title) => {
    renderAt(path, new FakeAuthService(null));
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeVisible();
    expect(screen.queryByText(/en construcción/)).toBeNull();
  });

  it('con sesión, / saluda con el alias (IDN-A19)', async () => {
    renderAt('/', new FakeAuthService(makeUser({ displayName: 'Ana Pérez' })));
    expect(await screen.findByText('Hola, Ana Pérez')).toBeVisible();
  });

  it('con sesión, / monta la Home real: una cuenta nueva ve el catálogo (FE-2, EJE-A1)', async () => {
    renderAt('/', new FakeAuthService(makeUser({ displayName: 'Ana Pérez' })), (backend) =>
      backend.putCatalogItem({
        id: 'back-sq',
        name: 'Back SQ',
        gimnastico: false,
        observacion: null,
        deleted: false,
      }),
    );
    expect(await screen.findByRole('link', { name: /Back SQ/ })).toBeVisible();
    expect(screen.queryByText(/en construcción/)).toBeNull();
  });
});

describe('alta de ejercicio (FE-3)', () => {
  it('/exercises/new monta la pantalla real', async () => {
    renderAt('/exercises/new', new FakeAuthService(makeUser()));
    expect(await screen.findByRole('button', { name: 'Guardar ejercicio' })).toBeVisible();
    expect(screen.queryByText(/en construcción/)).toBeNull();
  });
});

describe('detalle de ejercicio (FE-4)', () => {
  it('/exercises/:id monta la pantalla real', async () => {
    renderAt('/exercises/no-existe', new FakeAuthService(makeUser()));
    expect(
      await screen.findByRole('heading', { name: 'No encontramos ese ejercicio' }),
    ).toBeVisible();
    expect(screen.queryByText(/en construcción/)).toBeNull();
  });
});

describe('editar ejercicio (FE-5)', () => {
  it('/exercises/:id/edit monta la pantalla real', async () => {
    renderAt('/exercises/no-existe/edit', new FakeAuthService(makeUser()));
    expect(await screen.findByRole('link', { name: 'Volver al ejercicio' })).toBeVisible();
    expect(screen.queryByText(/en construcción/)).toBeNull();
  });
});

describe('tu cuenta (FE-6)', () => {
  it('/cuenta monta la pantalla real', async () => {
    renderAt('/cuenta', new FakeAuthService(makeUser()));
    expect(await screen.findByRole('button', { name: 'Cerrar sesión' })).toBeVisible();
    expect(screen.queryByText(/en construcción/)).toBeNull();
  });
});

describe('estadísticas (FE-19)', () => {
  it('STA-A1: /estadisticas monta la pantalla con sesión', async () => {
    renderAt('/estadisticas', new FakeAuthService(makeUser()));
    expect(await screen.findByRole('heading', { level: 1, name: 'Estadísticas' })).toBeVisible();
  });
});

describe('404 (FUN-A6)', () => {
  it.each([null, makeUser()])('con texto literal y salida al inicio (sesión: %o)', (user) => {
    renderAt('/no/existe', new FakeAuthService(user));
    expect(screen.getByText('404')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Esta página no existe' })).toBeVisible();
    expect(
      screen.getByText('Capaz el link está mal escrito o la página se movió.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute('href', '/');
  });
});

describe('sesión', () => {
  it('se suscribe una sola vez y se desuscribe al desmontar', () => {
    const auth = new FakeAuthService(makeUser());
    const router = createMemoryRouter(routes, { initialEntries: ['/'] });
    const { unmount } = render(
      <RepositoriesProvider value={fakeRepositories(auth).repositories}>
        <SessionProvider>
          <ThemeProvider>
            <RouterProvider router={router} />
          </ThemeProvider>
        </SessionProvider>
      </RepositoriesProvider>,
    );
    expect(auth.listenerCount).toBe(1);
    unmount();
    expect(auth.listenerCount).toBe(0);
  });
});

describe('safeRedirect', () => {
  it.each([
    [{ from: '/exercises/abc' }, '/exercises/abc'],
    [{ from: '/cuenta?x=1#y' }, '/cuenta?x=1#y'],
    [null, '/'],
    [undefined, '/'],
    [{}, '/'],
    [{ from: 42 }, '/'],
    [{ from: 'https://evil.example' }, '/'],
    [{ from: '//evil.example' }, '/'],
    [{ from: '/\\evil.example' }, '/'],
    [{ from: '/login' }, '/'],
    [{ from: '/register' }, '/'],
  ])('%o → %s', (state, expected) => {
    expect(safeRedirect(state)).toBe(expected);
  });
});
