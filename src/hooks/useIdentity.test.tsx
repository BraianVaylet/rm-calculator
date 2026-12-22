import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { SessionProvider, useSession } from '../app/session';
import { RepositoriesProvider } from '../data/RepositoriesContext';
import { todayLocal } from '../domain/format';
import { FakeAuthService, fakeRepositories, makeUser } from '../test/fakes';
import { useIdentity } from './useIdentity';

// 001 tech §3–§4: validar → servicio → precarga → alias en la sesión.
function setup() {
  const auth = new FakeAuthService(null);
  const { repositories, backend } = fakeRepositories(auth);
  const spies = {
    register: vi.spyOn(auth, 'registerWithEmail'),
    signIn: vi.spyOn(auth, 'signInWithEmail'),
    google: vi.spyOn(auth, 'signInWithGoogle'),
    reset: vi.spyOn(auth, 'sendPasswordReset'),
    seed: vi.spyOn(repositories.account, 'ensureSeeded'),
  };
  const wrapper = ({ children }: { children: ReactNode }) => (
    <RepositoriesProvider value={repositories}>
      <SessionProvider>{children}</SessionProvider>
    </RepositoriesProvider>
  );
  const hook = renderHook(() => ({ identity: useIdentity(), session: useSession() }), { wrapper });
  return { auth, backend, spies, ...hook };
}

const validRegister = {
  alias: 'Braian',
  email: 'braian@mail.com',
  password: 'secreta123',
  confirm: 'secreta123',
};

describe('useIdentity', () => {
  it('registro inválido rechaza VALIDATION con todos los campos y no llama al servicio', async () => {
    const { result, spies } = setup();
    await expect(
      result.current.identity.register({ alias: '', email: 'x', password: '1', confirm: '2' }),
    ).rejects.toMatchObject({
      code: 'VALIDATION',
      fields: expect.objectContaining({
        alias: expect.any(Array),
        email: expect.any(Array),
        password: expect.any(Array),
      }),
    });
    expect(spies.register).not.toHaveBeenCalled();
  });

  it('registro precarga con el alias tipeado y la sesión lo muestra', async () => {
    const { result, spies } = setup();
    await act(() => result.current.identity.register({ ...validRegister, alias: ' Braian ' }));
    expect(spies.register).toHaveBeenCalledWith({
      alias: 'Braian',
      email: 'braian@mail.com',
      password: 'secreta123',
    });
    expect(spies.seed).toHaveBeenCalledWith('u1', 'Braian', todayLocal());
    await waitFor(() => expect(result.current.session.user?.alias).toBe('Braian'));
  });

  it('registro: aunque la precarga la complete la sesión, usa el alias tipeado', async () => {
    const { result, spies, backend, auth } = setup();
    // Como Firebase: onChange llega antes de que el alias quede en displayName.
    spies.register.mockImplementationOnce(async ({ email, alias }) => {
      auth.emit(makeUser({ email, displayName: null }));
      return makeUser({ email, displayName: alias });
    });
    // La precarga del hook falla (señal mala); la completa la sesión.
    spies.seed.mockRejectedValueOnce(new Error('sin red'));
    await act(async () => {
      await result.current.identity.register(validRegister).catch(() => {});
    });
    await waitFor(async () =>
      expect(await backend.account.getProfile('u1')).toMatchObject({ alias: 'Braian' }),
    );
    for (const call of spies.seed.mock.calls) expect(call[1]).toBe('Braian');
  });

  it('Google precarga con aliasFromProfile', async () => {
    const { result, spies } = setup();
    await act(() => result.current.identity.signInWithGoogle());
    expect(spies.seed).toHaveBeenCalledWith('u1', 'Atleta', todayLocal());
  });

  it('Google cancelado o en redirect (null) no precarga', async () => {
    const { result, spies, auth } = setup();
    spies.google.mockResolvedValueOnce(null);
    await act(() => result.current.identity.signInWithGoogle());
    expect(spies.seed).not.toHaveBeenCalled();
    expect(auth.listenerCount).toBe(1);
  });

  it('login precarga (idempotente) y normaliza el email', async () => {
    const { result, spies, backend } = setup();
    await backend.account.ensureSeeded('u1', 'Guardado', todayLocal());
    await act(() =>
      result.current.identity.signInWithEmail({ email: ' Ana@Mail.com ', password: 'x' }),
    );
    expect(spies.signIn).toHaveBeenCalledWith('ana@mail.com', 'x');
    expect(spies.seed).toHaveBeenCalledWith('u1', expect.any(String), todayLocal());
    await waitFor(() => expect(result.current.session.user?.alias).toBe('Guardado'));
  });

  it('login sin contraseña rechaza VALIDATION sin llamar al servicio', async () => {
    const { result, spies } = setup();
    await expect(
      result.current.identity.signInWithEmail({ email: 'ana@mail.com', password: '' }),
    ).rejects.toMatchObject({ code: 'VALIDATION', fields: { password: expect.any(Array) } });
    expect(spies.signIn).not.toHaveBeenCalled();
  });

  it('recuperación normaliza el email y valida', async () => {
    const { result, spies } = setup();
    await act(() => result.current.identity.sendPasswordReset({ email: ' Ana@Mail.com ' }));
    expect(spies.reset).toHaveBeenCalledWith('ana@mail.com');
    await expect(
      result.current.identity.sendPasswordReset({ email: 'no-es-email' }),
    ).rejects.toMatchObject({ code: 'VALIDATION', fields: { email: expect.any(Array) } });
    expect(spies.reset).toHaveBeenCalledTimes(1);
  });

  it('si la precarga falla, el error sale igual (la sesión ya está abierta)', async () => {
    const { result, spies } = setup();
    spies.seed.mockRejectedValueOnce(new Error('x'));
    await expect(result.current.identity.signInWithGoogle()).rejects.toBeTruthy();
    await waitFor(() => expect(result.current.session.status).toBe('signedIn'));
  });
});
