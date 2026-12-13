import { act, render, screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AccountRepository, Profile } from '../data/ports';
import { RepositoriesProvider } from '../data/RepositoriesContext';
import { AppError } from '../domain/errors';
import { todayLocal } from '../domain/format';
import { FakeAuthService, fakeRepositories, makeUser } from '../test/fakes';
import { PROFILE_TIMEOUT_MS, SessionProvider, useAuthFlow, useSession } from './session';

// 001 tech §2: la sesión resuelve el alias y procesa la vuelta del redirect de Google.

function Probe() {
  const session = useSession();
  const flow = useAuthFlow();
  return (
    <>
      <p data-testid="status">{session.status}</p>
      <p data-testid="alias">{session.user?.alias ?? ''}</p>
      <p data-testid="redirect-error">{flow.redirectError?.code ?? ''}</p>
      <button type="button" onClick={() => void flow.refresh()}>
        refrescar
      </button>
      <button type="button" onClick={flow.clearRedirectError}>
        limpiar
      </button>
      <button type="button" onClick={() => flow.rememberAlias('Tipeado')}>
        recordar
      </button>
    </>
  );
}

function setup(
  auth = new FakeAuthService(),
  patch: (account: AccountRepository) => Partial<AccountRepository> = () => ({}),
) {
  const { repositories, backend } = fakeRepositories(auth);
  const account = { ...repositories.account, ...patch(repositories.account) };
  const spies = {
    ensureSeeded: vi.spyOn(account, 'ensureSeeded'),
    getProfile: vi.spyOn(account, 'getProfile'),
  };
  render(
    <RepositoriesProvider value={{ ...repositories, account }}>
      <SessionProvider>
        <Probe />
      </SessionProvider>
    </RepositoriesProvider>,
  );
  return { auth, account, backend, spies };
}

const text = (id: string) => screen.getByTestId(id).textContent;

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('resolución del alias (001 tech §2)', () => {
  it('arranca en loading hasta el primer onChange (IDN-A14)', () => {
    setup();
    expect(text('status')).toBe('loading');
  });

  it('el alias guardado en el perfil gana', async () => {
    const { auth, account } = setup();
    await account.ensureSeeded('u1', 'Braian', todayLocal());
    act(() => auth.emit(makeUser({ displayName: 'Otro Nombre' })));
    await waitFor(() => expect(text('alias')).toBe('Braian'));
    expect(text('status')).toBe('signedIn');
  });

  it('sin perfil usa aliasFromProfile', async () => {
    const { auth } = setup();
    act(() => auth.emit(makeUser({ displayName: 'Ana Pérez' })));
    await waitFor(() => expect(text('alias')).toBe('Ana Pérez'));
  });

  it('si getProfile rechaza usa el alias provisorio, sin error', async () => {
    const { auth } = setup(undefined, () => ({
      getProfile: async () => {
        throw new AppError('NETWORK');
      },
    }));
    act(() => auth.emit(makeUser({ displayName: null, email: 'lu@mail.com' })));
    await waitFor(() => expect(text('alias')).toBe('lu'));
    expect(text('status')).toBe('signedIn');
  });

  it('una resolución vieja que llega tarde se descarta', async () => {
    const slow = deferred<Profile | null>();
    const { auth } = setup(undefined, () => ({
      getProfile: async (uid: string) => (uid === 'viejo' ? slow.promise : { alias: 'Nueva' }),
    }));
    act(() => auth.emit(makeUser({ uid: 'viejo' })));
    act(() => auth.emit(makeUser({ uid: 'nuevo' })));
    await waitFor(() => expect(text('alias')).toBe('Nueva'));
    await act(async () => slow.resolve({ alias: 'Vieja' }));
    expect(text('alias')).toBe('Nueva');
  });

  it('un logout después de una resolución lenta queda en signedOut', async () => {
    const slow = deferred<Profile | null>();
    const { auth } = setup(undefined, () => ({ getProfile: () => slow.promise }));
    act(() => auth.emit(makeUser()));
    act(() => auth.emit(null));
    await act(async () => slow.resolve({ alias: 'Tarde' }));
    expect(text('status')).toBe('signedOut');
  });

  it('sin respuesta del perfil a tiempo entra con el alias provisorio y lo corrige al llegar', async () => {
    vi.useFakeTimers();
    const slow = deferred<Profile | null>();
    const { auth } = setup(undefined, () => ({ getProfile: () => slow.promise }));
    act(() => auth.emit(makeUser({ displayName: 'Provisorio' })));
    expect(text('status')).toBe('loading');
    await act(async () => vi.advanceTimersByTime(PROFILE_TIMEOUT_MS));
    expect(text('status')).toBe('signedIn');
    expect(text('alias')).toBe('Provisorio');
    await act(async () => slow.resolve({ alias: 'Guardado' }));
    expect(text('alias')).toBe('Guardado');
  });

  it('refresh() vuelve a leer el perfil', async () => {
    let stored: Profile = { alias: 'Viejo' };
    const { auth } = setup(undefined, () => ({ getProfile: async () => stored }));
    act(() => auth.emit(makeUser()));
    await waitFor(() => expect(text('alias')).toBe('Viejo'));
    stored = { alias: 'Nuevo' };
    act(() => screen.getByRole('button', { name: 'refrescar' }).click());
    await waitFor(() => expect(text('alias')).toBe('Nuevo'));
  });
});

// Revisión final FE-1 (I1): si la precarga falló con señal mala, la cuenta queda
// sin perfil; la sesión la completa en la próxima resolución con lectura exitosa.
describe('autocompletar la precarga', () => {
  // IDN-A9 y A10: primer acceso con Google → cuenta precargada con el alias derivado.
  it('perfil inexistente → precarga con aliasFromProfile y toma el alias', async () => {
    const { auth, spies, backend } = setup();
    act(() => auth.emit(makeUser({ displayName: 'Ana Pérez' })));
    await waitFor(() =>
      expect(spies.ensureSeeded).toHaveBeenCalledWith('u1', 'Ana Pérez', todayLocal()),
    );
    expect(await backend.account.getProfile('u1')).toEqual({ alias: 'Ana Pérez' });
    expect(text('alias')).toBe('Ana Pérez');
  });

  it('con rememberAlias usa el alias tipeado en el registro', async () => {
    const { auth, spies } = setup();
    act(() => screen.getByRole('button', { name: 'recordar' }).click());
    act(() => auth.emit(makeUser({ displayName: null, email: 'ana@mail.com' })));
    await waitFor(() => expect(text('alias')).toBe('Tipeado'));
    expect(spies.ensureSeeded).toHaveBeenCalledWith('u1', 'Tipeado', todayLocal());
  });

  it('si el perfil no se pudo leer (sin red) no precarga', async () => {
    const { auth, spies } = setup(undefined, () => ({
      getProfile: async () => {
        throw new AppError('NETWORK');
      },
    }));
    act(() => auth.emit(makeUser()));
    await waitFor(() => expect(text('status')).toBe('signedIn'));
    await act(async () => {});
    expect(spies.ensureSeeded).not.toHaveBeenCalled();
  });

  it('si la precarga falla sigue adentro y no reintenta en bucle', async () => {
    const { auth, spies } = setup(undefined, () => ({
      ensureSeeded: async () => {
        throw new AppError('NETWORK');
      },
    }));
    act(() => auth.emit(makeUser({ displayName: 'Ana' })));
    await waitFor(() => expect(spies.ensureSeeded).toHaveBeenCalledTimes(1));
    await act(async () => {});
    expect(text('status')).toBe('signedIn');
    expect(spies.ensureSeeded).toHaveBeenCalledTimes(1);
  });
});

describe('precarga sin bucle', () => {
  it('si la precarga resuelve pero el perfil sigue sin aparecer, no reintenta', async () => {
    const { auth, spies } = setup(undefined, () => ({
      getProfile: async () => null,
      ensureSeeded: async () => 'existing' as const,
    }));
    act(() => auth.emit(makeUser({ displayName: 'Ana' })));
    await waitFor(() => expect(spies.ensureSeeded).toHaveBeenCalledTimes(1));
    await act(async () => {});
    await act(async () => {});
    expect(spies.ensureSeeded).toHaveBeenCalledTimes(1);
  });
});

describe('redirect y precarga fallida', () => {
  it('si falla la precarga tras volver del redirect no queda redirectError', async () => {
    const auth = new FakeAuthService(null);
    auth.redirectResult = makeUser({ uid: 'g1' });
    setup(auth, () => ({
      ensureSeeded: async () => {
        throw new AppError('NETWORK');
      },
    }));
    await waitFor(() => expect(text('status')).toBe('signedIn'));
    await act(async () => {});
    expect(text('redirect-error')).toBe('');
  });
});

describe('vuelta del redirect de Google (001 tech §4)', () => {
  it('con usuario precarga la cuenta con aliasFromProfile y la sesión toma ese alias', async () => {
    const auth = new FakeAuthService(null);
    auth.redirectResult = makeUser({ uid: 'g1', displayName: 'Gimena Ruiz' });
    const { spies, backend } = setup(auth);
    await waitFor(() => expect(text('alias')).toBe('Gimena Ruiz'));
    expect(spies.ensureSeeded).toHaveBeenCalledWith('g1', 'Gimena Ruiz', todayLocal());
    expect(await backend.account.getProfile('g1')).toEqual({ alias: 'Gimena Ruiz' });
  });

  it('sin redirect pendiente no precarga nada', async () => {
    const { spies } = setup(new FakeAuthService(null));
    await waitFor(() => expect(text('status')).toBe('signedOut'));
    expect(spies.ensureSeeded).not.toHaveBeenCalled();
  });

  it('si el redirect rechaza expone redirectError y se puede limpiar', async () => {
    const auth = new FakeAuthService(null);
    auth.redirectResult = new AppError('USE_ORIGINAL_METHOD');
    setup(auth);
    await waitFor(() => expect(text('redirect-error')).toBe('USE_ORIGINAL_METHOD'));
    expect(text('status')).toBe('signedOut');
    act(() => screen.getByRole('button', { name: 'limpiar' }).click());
    expect(text('redirect-error')).toBe('');
  });

  // En desarrollo StrictMode monta, desmonta y vuelve a montar: el resultado del
  // redirect lo consume la primera llamada y la segunda recibe null.
  it.each([
    ['error', () => Promise.reject(new AppError('USE_ORIGINAL_METHOD'))],
    ['usuario', () => Promise.resolve(makeUser({ uid: 'g1', displayName: 'Gimena Ruiz' }))],
  ])('con StrictMode el %s de la primera llamada no se pierde', async (kind, first) => {
    const auth = new FakeAuthService(null);
    vi.spyOn(auth, 'completeGoogleRedirect')
      .mockImplementationOnce(() => new Promise((r) => setTimeout(r, 0)).then(first))
      .mockResolvedValue(null);
    const { repositories } = fakeRepositories(auth);
    const seed = vi.spyOn(repositories.account, 'ensureSeeded');
    render(
      <StrictMode>
        <RepositoriesProvider value={repositories}>
          <SessionProvider>
            <Probe />
          </SessionProvider>
        </RepositoriesProvider>
      </StrictMode>,
    );
    if (kind === 'error') {
      await waitFor(() => expect(text('redirect-error')).toBe('USE_ORIGINAL_METHOD'));
    } else {
      await waitFor(() => expect(seed).toHaveBeenCalledWith('g1', 'Gimena Ruiz', todayLocal()));
    }
  });

  it('CANCELLED no es un error para mostrar', async () => {
    const auth = new FakeAuthService(null);
    auth.redirectResult = new AppError('CANCELLED');
    setup(auth);
    await waitFor(() => expect(text('status')).toBe('signedOut'));
    await act(async () => {});
    expect(text('redirect-error')).toBe('');
  });
});
