import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { SessionProvider } from '../app/session';
import { RepositoriesProvider } from '../data/RepositoriesContext';
import { FakeAuthService, fakeRepositories, makeUser } from '../test/fakes';
import { useAccountDeletion } from './useAccountDeletion';

// Lo que la pantalla no puede ejercitar: dos envíos en el mismo tick, antes de
// que el render ponga el botón en carga (002 spec, edge case de doble toque).
describe('useAccountDeletion', () => {
  it('dos envíos en el mismo tick reautentican una sola vez', async () => {
    const auth = new FakeAuthService(null);
    const reauthenticate = vi
      .spyOn(auth, 'reauthenticate')
      .mockImplementation(() => new Promise<void>(() => {}));
    const { repositories } = fakeRepositories(auth);
    const wrapper = ({ children }: { children: ReactNode }) => (
      <RepositoriesProvider value={repositories}>
        <SessionProvider>{children}</SessionProvider>
      </RepositoriesProvider>
    );
    const user = {
      ...makeUser({ uid: 'ana' }),
      alias: 'Ana',
      isAdmin: false,
      roleKnown: true,
      accountCreatedAt: null,
    };
    const { result } = renderHook(() => useAccountDeletion(user, false), { wrapper });
    act(() => result.current.confirm());
    act(() => result.current.setPassword('secreto'));
    act(() => {
      result.current.submitPassword();
      result.current.submitPassword();
    });
    expect(reauthenticate).toHaveBeenCalledTimes(1);
  });

  // Security review FE-6: la contraseña no queda en memoria con el modal cerrado.
  it('cancelar borra la contraseña tipeada', () => {
    const { repositories } = fakeRepositories(new FakeAuthService(null));
    const wrapper = ({ children }: { children: ReactNode }) => (
      <RepositoriesProvider value={repositories}>
        <SessionProvider>{children}</SessionProvider>
      </RepositoriesProvider>
    );
    const user = {
      ...makeUser({ uid: 'ana' }),
      alias: 'Ana',
      isAdmin: false,
      roleKnown: true,
      accountCreatedAt: null,
    };
    const { result, rerender } = renderHook(({ blocked }) => useAccountDeletion(user, blocked), {
      wrapper,
      initialProps: { blocked: false },
    });
    act(() => result.current.confirm());
    act(() => result.current.setPassword('secreto'));
    act(() => result.current.cancel());
    expect(result.current.password).toBe('');

    act(() => result.current.confirm());
    act(() => result.current.setPassword('secreto'));
    rerender({ blocked: true });
    expect(result.current.step).toBe('idle');
    expect(result.current.password).toBe('');
  });
});
