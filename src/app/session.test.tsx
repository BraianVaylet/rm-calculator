import { act, render, screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SessionSnapshot } from '../data/localSnapshot';
import type { AccountRepository, CatalogRepository, Profile } from '../data/ports';
import { RepositoriesProvider } from '../data/RepositoriesContext';
import { AppError } from '../domain/errors';
import { DEFAULT_EXERCISES } from '../domain/exercises';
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
      <p data-testid="admin">{session.user ? String(session.user.isAdmin) : ''}</p>
      <p data-testid="role-known">{session.user ? String(session.user.roleKnown) : ''}</p>
      <p data-testid="created-at">{String(session.user?.accountCreatedAt)}</p>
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
  patchCatalog: (catalog: CatalogRepository) => Partial<CatalogRepository> = () => ({}),
  /** Copia local de un arranque anterior (MEJ-A7). */
  saved?: SessionSnapshot,
) {
  const { repositories, backend } = fakeRepositories(auth);
  if (saved) repositories.snapshot.writeSession(saved);
  const account = { ...repositories.account, ...patch(repositories.account) };
  const catalog = { ...repositories.catalog, ...patchCatalog(repositories.catalog) };
  const spies = {
    ensureSeeded: vi.spyOn(account, 'ensureSeeded'),
    getProfile: vi.spyOn(account, 'getProfile'),
    seedCatalog: vi.spyOn(catalog, 'ensureSeeded'),
  };
  render(
    <RepositoriesProvider value={{ ...repositories, account, catalog }}>
      <SessionProvider>
        <Probe />
      </SessionProvider>
    </RepositoriesProvider>,
  );
  return { auth, account, backend, spies, snapshot: repositories.snapshot };
}

const text = (id: string) => screen.getByTestId(id).textContent;

const profile = (alias: string, createdAt: number | null = 2000): Profile => ({ alias, createdAt });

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
      getProfile: async (uid: string) => (uid === 'viejo' ? slow.promise : profile('Nueva')),
    }));
    act(() => auth.emit(makeUser({ uid: 'viejo' })));
    act(() => auth.emit(makeUser({ uid: 'nuevo' })));
    await waitFor(() => expect(text('alias')).toBe('Nueva'));
    await act(async () => slow.resolve(profile('Vieja')));
    expect(text('alias')).toBe('Nueva');
  });

  it('un logout después de una resolución lenta queda en signedOut', async () => {
    const slow = deferred<Profile | null>();
    const { auth } = setup(undefined, () => ({ getProfile: () => slow.promise }));
    act(() => auth.emit(makeUser()));
    act(() => auth.emit(null));
    await act(async () => slow.resolve(profile('Tarde')));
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
    await act(async () => slow.resolve(profile('Guardado')));
    expect(text('alias')).toBe('Guardado');
  });

  it('refresh() vuelve a leer el perfil', async () => {
    let stored: Profile = profile('Viejo');
    const { auth } = setup(undefined, () => ({ getProfile: async () => stored }));
    act(() => auth.emit(makeUser()));
    await waitFor(() => expect(text('alias')).toBe('Viejo'));
    stored = profile('Nuevo');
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
    expect(await backend.account.getProfile('u1')).toMatchObject({ alias: 'Ana Pérez' });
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
    expect(await backend.account.getProfile('g1')).toMatchObject({ alias: 'Gimena Ruiz' });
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

// 009 tech §2 y tasks T5: la sesión sabe si la cuenta es del profe y, si lo es,
// completa la precarga del catálogo.
describe('isAdmin y precarga del catálogo (DATA-11)', () => {
  const catalogNames = async (backend: ReturnType<typeof setup>['backend']) => {
    const items = await new Promise<string[]>((resolve) => {
      const stop = backend.catalog.watch(
        (list) => {
          stop();
          resolve(list.map((i) => i.name));
        },
        () => {},
      );
    });
    return items;
  };

  it('un atleta entra con isAdmin false y no precarga el catálogo', async () => {
    const { auth, spies } = setup();
    act(() => auth.emit(makeUser()));
    await waitFor(() => expect(text('admin')).toBe('false'));
    await act(async () => {});
    expect(spies.seedCatalog).not.toHaveBeenCalled();
  });

  it('la primera vez que entra el profe se cargan los 11 ejercicios base (CAT-A2)', async () => {
    const auth = new FakeAuthService();
    const { spies, backend } = setup(auth, (account) => ({
      isAdmin: async (uid) => uid === 'profe' || account.isAdmin(uid),
    }));
    act(() => auth.emit(makeUser({ uid: 'profe' })));
    await waitFor(() => expect(text('admin')).toBe('true'));
    await waitFor(() => expect(spies.seedCatalog).toHaveBeenCalledTimes(1));
    expect((await catalogNames(backend)).sort()).toEqual([...DEFAULT_EXERCISES].sort());
  });

  it('en el mismo login la precarga del catálogo corre una sola vez, aunque se refresque', async () => {
    const { auth, spies } = setup(undefined, () => ({ isAdmin: async () => true }));
    act(() => auth.emit(makeUser()));
    await waitFor(() => expect(spies.seedCatalog).toHaveBeenCalledTimes(1));
    act(() => screen.getByRole('button', { name: 'refrescar' }).click());
    await act(async () => {});
    await act(async () => {});
    expect(spies.seedCatalog).toHaveBeenCalledTimes(1);
  });

  it('si isAdmin tarda más que el perfil, entra como atleta y se corrige al llegar', async () => {
    vi.useFakeTimers();
    const slow = deferred<boolean>();
    const { auth } = setup(undefined, () => ({
      getProfile: async () => profile('Profe'),
      isAdmin: () => slow.promise,
    }));
    act(() => auth.emit(makeUser()));
    await act(async () => vi.advanceTimersByTime(PROFILE_TIMEOUT_MS));
    expect(text('status')).toBe('signedIn');
    expect(text('admin')).toBe('false');
    await act(async () => slow.resolve(true));
    expect(text('admin')).toBe('true');
  });

  it('roleKnown: falso mientras no se sabe el rol, verdadero al saberlo aunque sea atleta', async () => {
    vi.useFakeTimers();
    const slow = deferred<boolean>();
    const { auth } = setup(undefined, () => ({
      getProfile: async () => profile('Ana'),
      isAdmin: () => slow.promise,
    }));
    act(() => auth.emit(makeUser()));
    await act(async () => vi.advanceTimersByTime(PROFILE_TIMEOUT_MS));
    expect(text('status')).toBe('signedIn');
    expect(text('role-known')).toBe('false');
    await act(async () => slow.resolve(false));
    expect(text('admin')).toBe('false');
    expect(text('role-known')).toBe('true');
  });

  it('roleKnown: un rol que falla cuenta como sabido (atleta)', async () => {
    const { auth } = setup(undefined, () => ({
      isAdmin: async () => {
        throw new AppError('NETWORK');
      },
    }));
    act(() => auth.emit(makeUser()));
    await waitFor(() => expect(text('role-known')).toBe('true'));
    expect(text('admin')).toBe('false');
  });

  it('si la precarga del catálogo falla, el profe entra igual', async () => {
    const { auth, spies } = setup(
      undefined,
      () => ({ isAdmin: async () => true }),
      () => ({
        ensureSeeded: async () => {
          throw new AppError('NETWORK');
        },
      }),
    );
    act(() => auth.emit(makeUser()));
    await waitFor(() => expect(spies.seedCatalog).toHaveBeenCalledTimes(1));
    await act(async () => {});
    expect(text('status')).toBe('signedIn');
    expect(text('admin')).toBe('true');
  });

  it('isAdmin que rechaza cuenta como atleta', async () => {
    const { auth, spies } = setup(undefined, () => ({
      isAdmin: async () => {
        throw new AppError('NETWORK');
      },
    }));
    act(() => auth.emit(makeUser()));
    await waitFor(() => expect(text('admin')).toBe('false'));
    await act(async () => {});
    expect(spies.seedCatalog).not.toHaveBeenCalled();
  });

  it('el profe sin señal entra como atleta; al reloguear con señal ve su rol y precarga', async () => {
    let online = false;
    const { auth, spies } = setup(undefined, () => ({
      isAdmin: async () => {
        if (!online) throw new AppError('NETWORK');
        return true;
      },
    }));
    act(() => auth.emit(makeUser({ uid: 'profe' })));
    await waitFor(() => expect(text('admin')).toBe('false'));
    online = true;
    act(() => auth.emit(null));
    act(() => auth.emit(makeUser({ uid: 'profe' })));
    await waitFor(() => expect(text('admin')).toBe('true'));
    await waitFor(() => expect(spies.seedCatalog).toHaveBeenCalledTimes(1));
  });

  it('al cambiar de cuenta se vuelve a preguntar', async () => {
    const isAdmin = vi.fn(async (uid: string) => uid === 'profe');
    const { auth } = setup(undefined, () => ({ isAdmin }));
    act(() => auth.emit(makeUser({ uid: 'profe' })));
    await waitFor(() => expect(text('admin')).toBe('true'));
    act(() => auth.emit(null));
    act(() => auth.emit(makeUser({ uid: 'atleta' })));
    await waitFor(() => expect(text('admin')).toBe('false'));
    expect(isAdmin).toHaveBeenCalledWith('atleta');
  });
});

describe('arranque instantáneo con la copia local (MEJ-A7, A8)', () => {
  const saved: SessionSnapshot = {
    ...makeUser({ uid: 'ana' }),
    alias: 'Anita',
    isAdmin: true,
    accountCreatedAt: 1000,
  };

  it('MEJ-A7: con copia arranca adentro con su alias y rol, sin esperar a Auth', () => {
    setup(new FakeAuthService(), undefined, undefined, saved);
    expect(text('status')).toBe('signedIn');
    expect(text('alias')).toBe('Anita');
    expect(text('admin')).toBe('true');
    expect(text('role-known')).toBe('true');
  });

  it('MEJ-A7: Auth confirma la misma cuenta y, sin perfil a tiempo, sigue con el alias y rol de la copia', async () => {
    vi.useFakeTimers();
    const never = new Promise<never>(() => {});
    const { auth } = setup(
      new FakeAuthService(),
      () => ({ getProfile: () => never, isAdmin: () => never }),
      undefined,
      saved,
    );
    act(() => auth.emit(makeUser({ uid: 'ana', displayName: 'Provisorio' })));
    await act(async () => vi.advanceTimersByTime(PROFILE_TIMEOUT_MS));
    expect(text('status')).toBe('signedIn');
    expect(text('alias')).toBe('Anita');
    expect(text('admin')).toBe('true');
  });

  it('USO-A11: la fecha de alta sale de la copia hasta que llega la del perfil', async () => {
    const { auth, snapshot } = setup(
      new FakeAuthService(),
      () => ({ getProfile: async () => profile('Anita', 3000) }),
      undefined,
      saved,
    );
    expect(text('created-at')).toBe('1000');
    act(() => auth.emit(makeUser({ uid: 'ana' })));
    await waitFor(() => expect(text('created-at')).toBe('3000'));
    await waitFor(() => expect(snapshot.readSession()?.accountCreatedAt).toBe(3000));
  });

  it('USO-A11: un perfil sin fecha no pisa la que ya se conocía', async () => {
    const { auth } = setup(
      new FakeAuthService(),
      () => ({ getProfile: async () => profile('Nueva', null) }),
      undefined,
      saved,
    );
    act(() => auth.emit(makeUser({ uid: 'ana' })));
    await waitFor(() => expect(text('alias')).toBe('Nueva'));
    expect(text('created-at')).toBe('1000');
  });

  it('MEJ-A8: si Auth dice que no hay sesión, sale y borra la copia', () => {
    const { auth, snapshot } = setup(new FakeAuthService(), undefined, undefined, saved);
    act(() => auth.emit(null));
    expect(text('status')).toBe('signedOut');
    expect(snapshot.readSession()).toBeNull();
  });

  it('MEJ-A8: si Auth resuelve otra cuenta, borra la copia antes de mostrarla', async () => {
    const { auth, snapshot } = setup(new FakeAuthService(), undefined, undefined, saved);
    const clear = vi.spyOn(snapshot, 'clear');
    act(() => auth.emit(makeUser({ uid: 'beto', displayName: 'Beto' })));
    expect(clear).toHaveBeenCalled();
    expect(text('alias')).not.toBe('Anita');
    await waitFor(() => expect(text('alias')).toBe('Beto'));
    expect(text('admin')).toBe('false');
  });

  it('MEJ-A7: al conocer perfil y rol guarda la copia para el próximo arranque', async () => {
    const { auth, backend, snapshot } = setup();
    await backend.account.ensureSeeded('profe', 'Profe', '2026-12-01');
    backend.setAdmin('profe');
    act(() => auth.emit(makeUser({ uid: 'profe' })));
    await waitFor(() =>
      expect(snapshot.readSession()).toMatchObject({ uid: 'profe', alias: 'Profe', isAdmin: true }),
    );
  });
});
