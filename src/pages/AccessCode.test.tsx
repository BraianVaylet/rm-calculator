import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RequireAccess, RequireAuth, RequireGuest } from '../app/guards';
import { SessionProvider } from '../app/session';
import type { SessionSnapshot } from '../data/localSnapshot';
import { RepositoriesProvider } from '../data/RepositoriesContext';
import type { AccessStatus } from '../domain/access';
import { AppError } from '../domain/errors';
import { ACCESS_TIMEOUT_MS } from '../hooks/useAccess';
import { useExercises } from '../hooks/useExercises';
import { FakeAuthService, fakeRepositories, makeUser } from '../test/fakes';
import type { MemoryBackend } from '../test/memoryRepositories';

// Spec 016 (ACC-A2..A6): la guarda del código y su pantalla, con los datos en memoria.

const CODE = 'BOX234';
const WRONG = 'El código no es correcto. Pedile el actual a tu profe.';
const OFFLINE = 'Necesitás conexión para esto. Revisá tu señal y probá de nuevo.';

type Repositories = ReturnType<typeof fakeRepositories>['repositories'];

async function setup({
  message = null,
  published = true,
  path = '/exercises/abc?tab=historial',
  prepare,
}: {
  message?: string | null;
  published?: boolean;
  path?: string;
  prepare?: (backend: MemoryBackend, repositories: Repositories) => unknown;
} = {}) {
  const auth = new FakeAuthService(makeUser({ uid: 'ana', email: 'ana@example.com' }));
  const { repositories, backend } = fakeRepositories(auth);
  await backend.account.ensureSeeded('ana', 'Ana', '2026-12-01');
  if (published) await backend.access.publish({ code: CODE, message });
  await prepare?.(backend, repositories);
  const status = vi.spyOn(repositories.access, 'status');
  const router = createMemoryRouter(
    [
      {
        element: <RequireAuth />,
        children: [
          {
            element: <RequireAccess />,
            children: [
              { path: '/', element: <h1>Home</h1> },
              { path: '/lista', element: <List /> },
              { path: '/exercises/abc', element: <h1>Ejercicio</h1> },
            ],
          },
        ],
      },
      { element: <RequireGuest />, children: [{ path: '/login', element: <h1>Login</h1> }] },
    ],
    { initialEntries: [path] },
  );
  render(
    <RepositoriesProvider value={repositories}>
      <SessionProvider>
        <RouterProvider router={router} />
      </SessionProvider>
    </RepositoriesProvider>,
  );
  return { user: userEvent.setup(), auth, router, repositories, backend, status };
}

function List() {
  const { error } = useExercises('ana');
  return <p>{error?.message ?? 'Lista'}</p>;
}

const codeScreen = () => screen.findByRole('heading', { level: 1, name: 'Código de acceso' });
const exercise = () => screen.findByRole('heading', { name: 'Ejercicio' });
const field = () => screen.getByRole('textbox', { name: 'Código' });
const enter = () => screen.getByRole('button', { name: 'Entrar' });

const savedSession: SessionSnapshot = {
  ...makeUser({ uid: 'ana', email: 'ana@example.com' }),
  alias: 'Ana',
  isAdmin: false,
  accountCreatedAt: null,
};

/** Un arranque con lo que quedó guardado la vez anterior. */
const known = (state: 'allowed' | 'required') => (_: MemoryBackend, r: Repositories) => {
  r.snapshot.writeSession(savedSession);
  r.snapshot.writeAccess('ana', state === 'allowed' ? { state } : { state, message: null });
};

function returnToApp() {
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

afterEach(() => {
  vi.useRealTimers();
});

describe('quién ve la pantalla del código', () => {
  it('ACC-A1: sin un código publicado entra cualquier cuenta', async () => {
    await setup({ published: false });
    expect(await exercise()).toBeInTheDocument();
  });

  it('ACC-A2: sin el código vigente reemplaza a la pantalla y no cambia la dirección', async () => {
    const { router } = await setup();
    expect(await codeScreen()).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Ejercicio' })).not.toBeInTheDocument();
    const { pathname, search } = router.state.location;
    expect(pathname + search).toBe('/exercises/abc?tab=historial');
  });

  it('ACC-A2: al cargarlo se ve lo que se iba a abrir', async () => {
    const { user, router } = await setup();
    await codeScreen();
    await user.type(field(), CODE);
    await user.click(enter());
    expect(await exercise()).toBeInTheDocument();
    expect(router.state.location.search).toBe('?tab=historial');
  });

  it('ACC-A2: el profe no la ve ni gasta la consulta', async () => {
    const { status } = await setup({ prepare: (backend) => backend.setAdmin('ana') });
    expect(await exercise()).toBeInTheDocument();
    expect(status).not.toHaveBeenCalled();
  });

  it('ACC-A5: con el código ya cargado entra directo', async () => {
    await setup({ prepare: (backend) => backend.access.redeem('ana', CODE) });
    expect(await exercise()).toBeInTheDocument();
  });

  it('mientras no se sabe muestra la pantalla de carga', async () => {
    let answer!: (status: AccessStatus) => void;
    await setup({
      prepare: (_, repositories) => {
        repositories.access.status = () =>
          new Promise((resolve) => {
            answer = resolve;
          });
      },
    });
    expect(screen.getByRole('status', { name: 'Cargando' })).toBeInTheDocument();
    await waitFor(() => expect(answer).toBeDefined());
    act(() => answer({ state: 'required', message: null }));
    expect(await codeScreen()).toBeInTheDocument();
  });
});

describe('la pantalla (ACC-A3)', () => {
  it('ACC-A3: título, explicación, comentario del profe, campo y acciones', async () => {
    await setup({ message: 'Cuota de enero al día.\nPreguntá en recepción.' });
    const title = await codeScreen();
    // El foco llega en un efecto, después de pintar.
    await waitFor(() => expect(title).toHaveFocus());
    expect(
      screen.getByText(
        'Para usar la app necesitás el código del box. Se carga una sola vez, hasta que tu profe publique otro.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/Cuota de enero al día\.\s+Preguntá en recepción\./)).toBeVisible();
    expect(field()).toHaveAttribute('autocapitalize', 'characters');
    expect(field()).toHaveAttribute('autocomplete', 'off');
    for (const name of ['Entrar', 'Cerrar sesión', 'Eliminar cuenta']) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument();
    }
  });

  it('ACC-A3: «Cerrar sesión» lleva al login', async () => {
    const { user } = await setup();
    await codeScreen();
    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    expect(await screen.findByRole('heading', { name: 'Login' })).toBeInTheDocument();
  });

  it('ACC-A3: «Eliminar cuenta» pide confirmar', async () => {
    const { user } = await setup();
    await codeScreen();
    await user.click(screen.getByRole('button', { name: 'Eliminar cuenta' }));
    const dialog = screen.getByRole('dialog', { name: '¿Eliminar tu cuenta?' });
    expect(within(dialog).getByRole('button', { name: 'Eliminar cuenta' })).toBeInTheDocument();
  });
});

describe('cargar el código (ACC-A4)', () => {
  it('ACC-A4: vale en minúsculas y con espacios, y con Enter', async () => {
    const { user } = await setup();
    await codeScreen();
    await user.type(field(), ' box 234 {Enter}');
    expect(await exercise()).toBeInTheDocument();
  });

  it.each([
    ['vacío', '', 'Ingresá el código'],
    ['uno que no es', 'OTRO22', WRONG],
  ])('ACC-A4: %s: lo dice debajo del campo, sin borrar lo escrito', async (_, typed, message) => {
    const { user } = await setup();
    await codeScreen();
    if (typed) await user.type(field(), typed);
    await user.click(enter());
    await waitFor(() => expect(field()).toHaveAccessibleDescription(message));
    expect(field()).toHaveValue(typed);
    expect(field()).toHaveFocus();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('ACC-A4: sin señal lo dice y no deja nada pendiente', async () => {
    const { user, backend, repositories } = await setup();
    await codeScreen();
    backend.setOnline(false);
    await user.type(field(), CODE);
    await user.click(enter());
    expect(await screen.findByRole('alert')).toHaveTextContent(OFFLINE);
    expect(field()).toHaveValue(CODE);
    expect(repositories.pending.count()).toBe(0);
  });
});

describe('cuándo se revisa (ACC-A6)', () => {
  it('ACC-A6: quien ya había entrado entra al instante y se revisa por detrás', async () => {
    await setup({ prepare: known('allowed') });
    expect(screen.getByRole('heading', { name: 'Ejercicio' })).toBeInTheDocument();
    expect(await codeScreen()).toBeInTheDocument();
  });

  it.each([
    ['al habilitado lo deja entrar', 'allowed', 'Ejercicio'],
    ['a quien se le pedía se le sigue pidiendo', 'required', 'Código de acceso'],
  ] as const)('ACC-A6: sin poder revisar, %s', async (_, state, heading) => {
    const { status } = await setup({
      prepare: (backend, repositories) => {
        known(state)(backend, repositories);
        backend.setOnline(false);
      },
    });
    await waitFor(() => expect(status).toHaveBeenCalled());
    await act(async () => {});
    expect(screen.getByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
  });

  it('ACC-A6: sin saber nada y sin señal, entra', async () => {
    await setup({ prepare: (backend) => backend.setOnline(false) });
    expect(await exercise()).toBeInTheDocument();
  });

  it('ACC-A6: si la revisión tarda, entra y la corrige cuando llega', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let answer!: (status: AccessStatus) => void;
    await setup({
      prepare: (_, repositories) => {
        repositories.access.status = () =>
          new Promise((resolve) => {
            answer = resolve;
          });
      },
    });
    await waitFor(() => expect(answer).toBeDefined());
    act(() => {
      vi.advanceTimersByTime(ACCESS_TIMEOUT_MS);
    });
    expect(screen.getByRole('heading', { name: 'Ejercicio' })).toBeInTheDocument();
    await act(async () => answer({ state: 'required', message: null }));
    expect(await codeScreen()).toBeInTheDocument();
  });

  it('ACC-A6: al volver a la app se revisa solo si cambió el día', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true, now: new Date(2026, 11, 22, 20) });
    const { status, backend } = await setup({
      prepare: (b) => b.access.redeem('ana', CODE),
    });
    await exercise();
    await backend.access.publish({ code: 'NUEVO2', message: null });
    returnToApp();
    await act(async () => {});
    expect(status).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { name: 'Ejercicio' })).toBeInTheDocument();
    vi.setSystemTime(new Date(2026, 11, 23, 8));
    returnToApp();
    expect(await codeScreen()).toBeInTheDocument();
    expect(status).toHaveBeenCalledTimes(2);
  });

  it('ACC-A8: si el servidor niega el catálogo sin nada guardado, se vuelve a revisar', async () => {
    let deny!: () => void;
    const { status } = await setup({
      path: '/lista',
      prepare: async (backend, repositories) => {
        await backend.access.redeem('ana', CODE);
        const real = repositories.exercises;
        repositories.exercises = (uid) => ({
          ...real(uid),
          watchList: (_onData, onError) => {
            deny = () => onError(new AppError('ACCESS_REQUIRED'));
            return () => {};
          },
        });
      },
    });
    await screen.findByText('Lista');
    status.mockResolvedValue({ state: 'required', message: null });
    act(() => deny());
    expect(await codeScreen()).toBeInTheDocument();
  });

  it('ACC-A6: lo que se supo queda guardado para el próximo arranque', async () => {
    const { user, repositories } = await setup({ message: 'Pasá por recepción' });
    await codeScreen();
    expect(repositories.snapshot.readAccess('ana')).toEqual({
      state: 'required',
      message: 'Pasá por recepción',
    });
    await user.type(field(), CODE);
    await user.click(enter());
    await exercise();
    expect(repositories.snapshot.readAccess('ana')).toEqual({ state: 'allowed' });
  });
});
