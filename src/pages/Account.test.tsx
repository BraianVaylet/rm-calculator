import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RequireAuth, RequireGuest } from '../app/guards';
import { SessionProvider } from '../app/session';
import { ThemeProvider } from '../app/theme';
import { APP_VERSION } from '../app/version';
import type { AuthUser } from '../data/ports';
import { RepositoriesProvider } from '../data/RepositoriesContext';
import { AppError } from '../domain/errors';
import { VALIDATION_MESSAGES } from '../domain/schemas';
import { FakeAuthService, fakeRepositories, makeUser } from '../test/fakes';
import { AccountPage } from './Account';

// Spec 002 (CTA-A1..A10) con el auth fake y los datos en memoria. Las guardas
// reales deciden a dónde se va cuando la sesión termina.

function deferred() {
  let resolve!: () => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

async function setup({
  user: overrides = {},
  pending = 0,
  admin = false,
}: {
  user?: Partial<AuthUser>;
  pending?: number;
  admin?: boolean;
} = {}) {
  const auth = new FakeAuthService(
    makeUser({ uid: 'ana', email: 'ana@example.com', displayName: 'Ana', ...overrides }),
  );
  const { repositories, backend } = fakeRepositories(auth);
  await backend.account.ensureSeeded('ana', 'Ana Paula', '2026-12-01');
  if (admin) backend.setAdmin('ana');
  const writes = Array.from({ length: pending }, () => deferred());
  for (const write of writes) repositories.pending.track(write.promise);
  const calls: string[] = [];
  const reauthenticate = vi.spyOn(auth, 'reauthenticate').mockImplementation(async (password) => {
    calls.push(password === undefined ? 'reauth' : `reauth:${password}`);
  });
  const deleteAllData = vi
    .spyOn(backend.account, 'deleteAllData')
    .mockImplementation(async (uid) => {
      calls.push(`deleteAllData:${uid}`);
    });
  const deleteAccount = vi.spyOn(auth, 'deleteAccount').mockImplementation(async () => {
    calls.push('deleteAccount');
    auth.emit(null);
  });
  const signOut = vi.spyOn(auth, 'signOut');

  const router = createMemoryRouter(
    [
      {
        element: <RequireAuth />,
        children: [
          { path: '/', element: <h1>Home</h1> },
          { path: '/cuenta', element: <AccountPage /> },
          { path: '/exercises/abc', element: <h1>Ejercicio</h1> },
        ],
      },
      { element: <RequireGuest />, children: [{ path: '/login', element: <h1>Login</h1> }] },
    ],
    { initialEntries: ['/', '/cuenta'], initialIndex: 1 },
  );
  render(
    <RepositoriesProvider value={repositories}>
      <SessionProvider>
        <ThemeProvider>
          <RouterProvider router={router} />
        </ThemeProvider>
      </SessionProvider>
    </RepositoriesProvider>,
  );
  await screen.findByRole('heading', { level: 1, name: 'Tu cuenta' });
  return {
    user: userEvent.setup(),
    auth,
    router,
    repositories,
    backend,
    writes,
    calls,
    reauthenticate,
    deleteAllData,
    deleteAccount,
    signOut,
  };
}

const dialog = (name: string) => screen.getByRole('dialog', { name });
const deleteButton = () => screen.getByRole('button', { name: 'Eliminar cuenta' });

async function confirmDeletion(user: ReturnType<typeof userEvent.setup>) {
  await user.click(deleteButton());
  await user.click(
    within(dialog('¿Eliminar tu cuenta?')).getByRole('button', { name: 'Eliminar cuenta' }),
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Tu cuenta (CTA-A1)', () => {
  it('link a Ejercicios, alias y email, cerrar sesión y eliminar la cuenta', async () => {
    await setup();
    expect(screen.getByRole('link', { name: 'Volver a Ejercicios' })).toHaveAttribute('href', '/');
    expect(screen.getByText('Ana Paula')).toBeInTheDocument();
    expect(screen.getByText('ana@example.com')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeInTheDocument();
    expect(deleteButton()).toBeInTheDocument();
  });
});

describe('Editar el alias (ACC-A15)', () => {
  const alias = () => within(dialog('Editar alias')).getByRole('textbox', { name: 'Alias' });
  const save = () => within(dialog('Editar alias')).getByRole('button', { name: 'Guardar' });

  async function edit(user: ReturnType<typeof userEvent.setup>, value: string) {
    await user.click(screen.getByRole('button', { name: 'Editar alias' }));
    await user.clear(alias());
    if (value) await user.type(alias(), value);
    await user.click(save());
  }

  it('ACC-A15: arranca con el actual, y el nuevo se ve al instante y queda para el próximo arranque', async () => {
    const { user, repositories } = await setup();
    await user.click(screen.getByRole('button', { name: 'Editar alias' }));
    expect(alias()).toHaveValue('Ana Paula');
    expect(alias()).toHaveFocus();
    await user.clear(alias());
    await user.type(alias(), ' Ana P {Enter}');
    expect(await screen.findByText('Ana P')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await repositories.account.getProfile('ana')).toMatchObject({ alias: 'Ana P' });
    expect(repositories.snapshot.readSession()).toMatchObject({ alias: 'Ana P' });
  });

  it('ACC-A15: también sin señal, y queda pendiente de sincronizar', async () => {
    const { user, repositories, backend } = await setup();
    backend.setOnline(false);
    await edit(user, 'Anita');
    expect(await screen.findByText('Anita')).toBeInTheDocument();
    expect(repositories.pending.count()).toBe(1);
  });

  it.each([
    ['A', VALIDATION_MESSAGES.aliasLength],
    ['', VALIDATION_MESSAGES.aliasLength],
  ])('ACC-A15: fuera de límites lo dice y no cambia nada: «%s»', async (value, message) => {
    const { user, repositories } = await setup();
    await edit(user, value);
    await vi.waitFor(() => expect(alias()).toHaveAccessibleDescription(message));
    expect(alias()).toHaveFocus();
    expect(await repositories.account.getProfile('ana')).toMatchObject({ alias: 'Ana Paula' });
  });

  it('ACC-A15: sin cambios no escribe, y «Cancelar» descarta lo escrito', async () => {
    const { user, repositories } = await setup();
    const update = vi.spyOn(repositories.account, 'updateAlias');
    await edit(user, 'Ana Paula');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Editar alias' }));
    await user.type(alias(), ' otra');
    await user.click(within(dialog('Editar alias')).getByRole('button', { name: 'Cancelar' }));
    expect(update).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Editar alias' }));
    expect(alias()).toHaveValue('Ana Paula');
  });
});

describe('Versión de la app (CTA-A11)', () => {
  it('CTA-A11: muestra la versión al pie de la cuenta', async () => {
    await setup();
    expect(screen.getByText(`Versión ${APP_VERSION}`)).toBeVisible();
  });
});

describe('Apariencia (USO-A13)', () => {
  it('USO-A13: la card tiene el tema y las cinco muestras de color', async () => {
    await setup();
    const card = screen.getByRole('region', { name: 'Apariencia' });
    expect(within(card).getByRole('button', { name: /^Usar tema/ })).toBeInTheDocument();
    const colors = within(card).getByRole('group', { name: 'Color de la app' });
    expect(within(colors).getAllByRole('button')).toHaveLength(5);
  });

  it('CTA-A12 (retirado): «Estadísticas» se abre desde el encabezado, no desde acá', async () => {
    await setup();
    expect(screen.queryByRole('link', { name: 'Estadísticas' })).toBeNull();
  });
});

describe('Compartir la app (spec 015)', () => {
  it('USO-A20: el admin la abre desde acá', async () => {
    const { user } = await setup({ admin: true });
    await user.click(await screen.findByRole('button', { name: 'Compartir la app' }));
    expect(dialog('Compartir la app')).toBeInTheDocument();
  });

  it('USO-A20: un atleta no ve la opción', async () => {
    await setup();
    expect(screen.queryByRole('button', { name: 'Compartir la app' })).not.toBeInTheDocument();
  });
});

describe('Código de acceso (spec 016)', () => {
  it('ACC-A9: el admin lo abre desde acá', async () => {
    await setup({ admin: true });
    expect(await screen.findByRole('link', { name: 'Código de acceso' })).toHaveAttribute(
      'href',
      '/cuenta/codigo',
    );
  });

  it('ACC-A9: un atleta no ve la opción', async () => {
    await setup();
    expect(screen.queryByRole('link', { name: 'Código de acceso' })).not.toBeInTheDocument();
  });
});

describe('Cerrar sesión (CTA-A2, A3, A4)', () => {
  it('sin pendientes cierra directo y vuelve al login', async () => {
    const { user, signOut } = await setup();
    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Login' })).toBeInTheDocument();
  });

  // OFF-A7
  it('con pendientes pide confirmación; Cancelar no cierra y «Cerrar sesión igual» sí', async () => {
    const { user, signOut } = await setup({ pending: 1 });
    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    const confirm = dialog('¿Cerrar sesión?');
    expect(confirm).toHaveAccessibleDescription(
      'Tenés cambios sin sincronizar. Si cerrás sesión sin conexión se van a perder.',
    );
    await user.click(within(confirm).getByRole('button', { name: 'Cancelar' }));
    expect(signOut).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    await user.click(
      within(dialog('¿Cerrar sesión?')).getByRole('button', { name: 'Cerrar sesión igual' }),
    );
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('heading', { name: 'Login' })).toBeInTheDocument();
  });

  it('USO-A15: el siguiente ingreso va al inicio, no a «Tu cuenta»', async () => {
    const { user, auth, router } = await setup();
    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    await screen.findByRole('heading', { name: 'Login' });
    act(() => auth.emit(makeUser({ uid: 'beto' })));
    expect(await screen.findByRole('heading', { name: 'Home' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });

  it('USO-A15, FUN-A4: si la sesión se cae sola, se vuelve a donde se estaba', async () => {
    const { auth, router } = await setup();
    await act(() => router.navigate('/exercises/abc'));
    act(() => auth.emit(null));
    await screen.findByRole('heading', { name: 'Login' });
    act(() => auth.emit(makeUser({ uid: 'ana' })));
    expect(await screen.findByRole('heading', { name: 'Ejercicio' })).toBeInTheDocument();
  });

  it('USO-A15: si cerrar falla y después la sesión se cae sola, el destino se recuerda', async () => {
    const { user, auth, signOut, router } = await setup();
    signOut.mockRejectedValueOnce(new AppError('NETWORK'));
    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(new AppError('NETWORK').message);
    act(() => auth.emit(null));
    await screen.findByRole('heading', { name: 'Login' });
    act(() => auth.emit(makeUser({ uid: 'ana' })));
    await screen.findByRole('heading', { name: 'Tu cuenta' });
    expect(router.state.location.pathname).toBe('/cuenta');
  });

  it('volver atrás después de cerrar sesión muestra el login, no la cuenta', async () => {
    const { user, router } = await setup();
    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    await screen.findByRole('heading', { name: 'Login' });
    await act(() => router.navigate(-1));
    expect(screen.getByRole('heading', { name: 'Login' })).toBeInTheDocument();
    expect(screen.queryByText('Ana Paula')).not.toBeInTheDocument();
  });
});

describe('«Eliminar cuenta» (CTA-A8, USO-A18)', () => {
  it('USO-A18: es un enlace en `danger` al final, sin card ni botón rojo', async () => {
    await setup();
    expect(deleteButton()).toHaveClass('bv-link');
    expect(deleteButton()).toHaveAttribute('data-tone', 'danger');
    expect(deleteButton().closest('.bv-card')).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Borrar mi cuenta' })).toBeNull();
    // Es la última acción de la pantalla.
    expect(within(screen.getByRole('main')).getAllByRole('button').at(-1)).toBe(deleteButton());
  });

  it('sin pendientes: texto de baja y botón activo', async () => {
    await setup();
    expect(deleteButton()).toHaveAccessibleDescription('Se borran tu cuenta y todos tus RMs.');
    expect(deleteButton()).not.toHaveAttribute('aria-disabled');
  });

  it('con pendientes: texto de espera y botón deshabilitado que no abre nada', async () => {
    const { user } = await setup({ pending: 1 });
    expect(deleteButton()).toHaveAccessibleDescription(
      'Esperá a que se sincronicen tus cambios para poder eliminarla.',
    );
    expect(deleteButton()).toHaveAttribute('aria-disabled', 'true');
    await user.click(deleteButton());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('al sincronizar se habilita', async () => {
    const { writes } = await setup({ pending: 1 });
    await act(async () => writes[0]?.resolve());
    expect(deleteButton()).not.toHaveAttribute('aria-disabled');
  });

  it('una escritura nueva con la confirmación abierta la cierra', async () => {
    const { user, repositories } = await setup();
    await user.click(deleteButton());
    expect(dialog('¿Eliminar tu cuenta?')).toBeInTheDocument();
    act(() => repositories.pending.track(new Promise<void>(() => {})));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(deleteButton()).toHaveAttribute('aria-disabled', 'true');
  });
});

describe('Eliminar cuenta (CTA-A5, A6, A7)', () => {
  it('pide confirmación con los textos de la spec; Cancelar no borra', async () => {
    const { user, calls } = await setup();
    await user.click(deleteButton());
    const confirm = dialog('¿Eliminar tu cuenta?');
    expect(confirm).toHaveAccessibleDescription(
      'Se van a borrar tu cuenta y todos tus datos. No se puede deshacer.',
    );
    await user.click(within(confirm).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(calls).toEqual([]);
  });

  it('con email: modal de contraseña, reauth, borrado de datos, de la cuenta y login', async () => {
    const { user, calls, auth } = await setup();
    await confirmDeletion(user);
    const modal = dialog('Confirmá que sos vos');
    expect(
      within(modal).getByText('Por seguridad, ingresá tu contraseña para eliminar la cuenta.'),
    ).toBeInTheDocument();
    expect(calls).toEqual([]);
    await user.type(within(modal).getByLabelText('Contraseña'), 'secreto-123');
    await user.click(within(modal).getByRole('button', { name: 'Confirmar y eliminar' }));
    expect(calls).toEqual(['reauth:secreto-123', 'deleteAllData:ana', 'deleteAccount']);
    expect(await screen.findByRole('heading', { name: 'Login' })).toBeInTheDocument();
    // USO-A15: quien entre después no cae en «Tu cuenta».
    act(() => auth.emit(makeUser({ uid: 'beto' })));
    expect(await screen.findByRole('heading', { name: 'Home' })).toBeInTheDocument();
  });

  it('contraseña vacía: error en el campo y no reautentica', async () => {
    const { user, calls } = await setup();
    await confirmDeletion(user);
    const modal = dialog('Confirmá que sos vos');
    await user.click(within(modal).getByRole('button', { name: 'Confirmar y eliminar' }));
    expect(within(modal).getByLabelText('Contraseña')).toHaveAccessibleDescription(
      VALIDATION_MESSAGES.passwordRequired,
    );
    expect(calls).toEqual([]);
  });

  it('contraseña incorrecta: error dentro del modal, campo limpio y reintento', async () => {
    const { user, calls, reauthenticate } = await setup();
    reauthenticate.mockRejectedValueOnce(new AppError('BAD_CREDENTIALS'));
    await confirmDeletion(user);
    const modal = dialog('Confirmá que sos vos');
    const field = within(modal).getByLabelText('Contraseña');
    await user.type(field, 'mala');
    await user.click(within(modal).getByRole('button', { name: 'Confirmar y eliminar' }));
    expect(field).toHaveAccessibleDescription(new AppError('BAD_CREDENTIALS').message);
    expect(field).toHaveValue('');
    expect(field).toHaveFocus();
    expect(calls).toEqual([]);

    await user.type(field, 'buena');
    await user.click(within(modal).getByRole('button', { name: 'Confirmar y eliminar' }));
    expect(calls).toEqual(['reauth:buena', 'deleteAllData:ana', 'deleteAccount']);
  });

  it('otro error con el modal abierto se muestra dentro del modal', async () => {
    const { user, reauthenticate } = await setup();
    reauthenticate.mockRejectedValueOnce(new AppError('RATE_LIMITED'));
    await confirmDeletion(user);
    const modal = dialog('Confirmá que sos vos');
    await user.type(within(modal).getByLabelText('Contraseña'), 'x');
    await user.click(within(modal).getByRole('button', { name: 'Confirmar y eliminar' }));
    expect(within(modal).getByRole('alert')).toHaveTextContent(
      new AppError('RATE_LIMITED').message,
    );
  });

  it('REAUTH_REQUIRED al borrar la identidad reabre el modal y el reintento termina', async () => {
    const { user, calls, deleteAccount, auth } = await setup();
    deleteAccount.mockImplementationOnce(async () => {
      calls.push('deleteAccount');
      throw new AppError('REAUTH_REQUIRED');
    });
    await confirmDeletion(user);
    await user.type(screen.getByLabelText('Contraseña'), 'uno');
    await user.click(screen.getByRole('button', { name: 'Confirmar y eliminar' }));
    const modal = dialog('Confirmá que sos vos');
    expect(within(modal).getByLabelText('Contraseña')).toHaveValue('');
    expect(within(modal).queryByRole('alert')).not.toBeInTheDocument();

    deleteAccount.mockImplementation(async () => {
      calls.push('deleteAccount');
      auth.emit(null);
    });
    await user.type(within(modal).getByLabelText('Contraseña'), 'dos');
    await user.click(within(modal).getByRole('button', { name: 'Confirmar y eliminar' }));
    expect(calls).toEqual([
      'reauth:uno',
      'deleteAllData:ana',
      'deleteAccount',
      'reauth:dos',
      'deleteAllData:ana',
      'deleteAccount',
    ]);
  });

  it('doble toque en «Confirmar y eliminar»: una sola operación', async () => {
    const { user, reauthenticate } = await setup();
    const slow = deferred();
    reauthenticate.mockImplementation(() => slow.promise);
    await confirmDeletion(user);
    const modal = dialog('Confirmá que sos vos');
    await user.type(within(modal).getByLabelText('Contraseña'), 'x');
    const submit = within(modal).getByRole('button', { name: 'Confirmar y eliminar' });
    await user.click(submit);
    await user.click(submit);
    expect(reauthenticate).toHaveBeenCalledTimes(1);
  });
});

describe('Eliminar cuenta con Google (CTA-A6, A10)', () => {
  it('reabre el flujo de Google (sin contraseña) y borra todo', async () => {
    const { user, calls } = await setup({ user: { provider: 'google' } });
    await confirmDeletion(user);
    expect(screen.queryByRole('dialog', { name: 'Confirmá que sos vos' })).not.toBeInTheDocument();
    expect(calls).toEqual(['reauth', 'deleteAllData:ana', 'deleteAccount']);
    expect(await screen.findByRole('heading', { name: 'Login' })).toBeInTheDocument();
  });

  it('cancelar Google no muestra error ni borra', async () => {
    const { user, calls, reauthenticate } = await setup({ user: { provider: 'google' } });
    reauthenticate.mockRejectedValueOnce(new AppError('CANCELLED'));
    await confirmDeletion(user);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(calls).toEqual([]);
  });

  it('otro error de Google va al banner', async () => {
    const { user, reauthenticate } = await setup({ user: { provider: 'google' } });
    reauthenticate.mockRejectedValueOnce(new AppError('RATE_LIMITED'));
    await confirmDeletion(user);
    expect(screen.getByRole('alert')).toHaveTextContent(new AppError('RATE_LIMITED').message);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('Sin conexión (CTA-A9)', () => {
  // OFF-A6
  it('muestra el mensaje de conexión y no intenta nada', async () => {
    const { user, calls } = await setup();
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    await confirmDeletion(user);
    expect(screen.getByRole('alert')).toHaveTextContent(new AppError('NETWORK').message);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(calls).toEqual([]);
  });
});
