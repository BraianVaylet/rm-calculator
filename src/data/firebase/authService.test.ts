import type { Auth, User } from 'firebase/auth';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createAuthService } from './authService';

// Lo que el emulador no cubre: popup y redirect de Google, y el orden de las
// llamadas. La integración real está en tests/integration/authService.test.ts.
const fa = vi.hoisted(() => ({
  createUserWithEmailAndPassword: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  signInWithPopup: vi.fn(),
  signInWithRedirect: vi.fn(),
  getRedirectResult: vi.fn(),
  updateProfile: vi.fn(),
  sendEmailVerification: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  reauthenticateWithCredential: vi.fn(),
  reauthenticateWithPopup: vi.fn(),
  deleteUser: vi.fn(),
  signOut: vi.fn(),
  onAuthStateChanged: vi.fn(),
  credential: vi.fn((email: string, password: string) => ({ email, password })),
}));

const resolver = vi.hoisted(() => ({ name: 'browserPopupRedirectResolver' }));

vi.mock('firebase/auth', () => ({
  ...fa,
  browserPopupRedirectResolver: resolver,
  GoogleAuthProvider: class {},
  EmailAuthProvider: { credential: fa.credential },
}));

const user = {
  uid: 'u1',
  email: 'atleta@example.com',
  emailVerified: false,
  displayName: 'Atleta',
  providerData: [{ providerId: 'password' }],
} as User;

const fbError = (code: string) => Object.assign(new Error(code), { code });

/** Marca de redirect en memoria (en la app, sessionStorage de la pestaña). */
function memoryRedirectMark(started = false) {
  let value = started;
  return {
    mark: vi.fn(() => {
      value = true;
    }),
    consume: vi.fn(() => {
      const was = value;
      value = false;
      return was;
    }),
  };
}

function setup({
  standalone = false,
  currentUser = user as User | null,
  redirectStarted = true,
} = {}) {
  const clearLocalData = vi.fn(async () => {});
  const auth = { currentUser } as Auth;
  const redirectMark = memoryRedirectMark(redirectStarted);
  const service = createAuthService({
    auth,
    clearLocalData,
    isStandalone: () => standalone,
    redirectMark,
  });
  return { service, clearLocalData, auth, redirectMark };
}

beforeEach(() => {
  for (const fn of Object.values(fa)) fn.mockReset();
  fa.credential.mockImplementation((email: string, password: string) => ({ email, password }));
  fa.updateProfile.mockResolvedValue(undefined);
  fa.sendEmailVerification.mockResolvedValue(undefined);
});

describe('completeGoogleRedirect (001 tech §4)', () => {
  it('con resultado devuelve el usuario', async () => {
    fa.getRedirectResult.mockResolvedValue({ user });
    expect(await setup().service.completeGoogleRedirect()).toMatchObject({ uid: 'u1' });
  });

  it('sin redirect pendiente devuelve null', async () => {
    fa.getRedirectResult.mockResolvedValue(null);
    expect(await setup().service.completeGoogleRedirect()).toBeNull();
  });

  it.each(['auth/user-cancelled', 'auth/popup-closed-by-user'])('%s → null', async (code) => {
    fa.getRedirectResult.mockRejectedValue(fbError(code));
    expect(await setup().service.completeGoogleRedirect()).toBeNull();
  });

  it('MEJ-A6: sin un redirect iniciado por la app no consulta a Google', async () => {
    expect(await setup({ redirectStarted: false }).service.completeGoogleRedirect()).toBeNull();
    expect(fa.getRedirectResult).not.toHaveBeenCalled();
  });

  it('MEJ-A6: con redirect iniciado lo consulta una sola vez, con el resolver explícito', async () => {
    fa.getRedirectResult.mockResolvedValue(null);
    const { service } = setup();
    await service.completeGoogleRedirect();
    await service.completeGoogleRedirect();
    expect(fa.getRedirectResult).toHaveBeenCalledTimes(1);
    expect(fa.getRedirectResult).toHaveBeenCalledWith(expect.anything(), resolver);
  });

  it('cuenta existente con otro método → USE_ORIGINAL_METHOD', async () => {
    fa.getRedirectResult.mockRejectedValue(
      fbError('auth/account-exists-with-different-credential'),
    );
    await expect(setup().service.completeGoogleRedirect()).rejects.toMatchObject({
      code: 'USE_ORIGINAL_METHOD',
    });
  });
});

describe('signInWithGoogle (001 tech §4)', () => {
  it('con popup devuelve el usuario', async () => {
    fa.signInWithPopup.mockResolvedValue({ user });
    expect(await setup().service.signInWithGoogle()).toEqual({
      uid: 'u1',
      email: 'atleta@example.com',
      emailVerified: false,
      displayName: 'Atleta',
      provider: 'password',
    });
    expect(fa.signInWithRedirect).not.toHaveBeenCalled();
  });

  it('en la PWA instalada usa redirect y devuelve null', async () => {
    fa.signInWithRedirect.mockResolvedValue(undefined);
    expect(await setup({ standalone: true }).service.signInWithGoogle()).toBeNull();
    expect(fa.signInWithPopup).not.toHaveBeenCalled();
    expect(fa.signInWithRedirect).toHaveBeenCalledTimes(1);
  });

  it('MEJ-A6: el redirect marca la pestaña antes de salir y pasa el resolver', async () => {
    fa.signInWithRedirect.mockResolvedValue(undefined);
    const { service, redirectMark } = setup({ standalone: true, redirectStarted: false });
    await service.signInWithGoogle();
    expect(redirectMark.mark).toHaveBeenCalledOnce();
    expect(redirectMark.mark.mock.invocationCallOrder[0]).toBeLessThan(
      fa.signInWithRedirect.mock.invocationCallOrder[0] ?? 0,
    );
    expect(fa.signInWithRedirect).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      resolver,
    );
  });

  it('MEJ-A6: el popup recibe el resolver explícito', async () => {
    fa.signInWithPopup.mockResolvedValue({ user });
    await setup().service.signInWithGoogle();
    expect(fa.signInWithPopup).toHaveBeenCalledWith(expect.anything(), expect.anything(), resolver);
  });

  it('si el navegador bloquea el popup, cae a redirect', async () => {
    fa.signInWithPopup.mockRejectedValue(fbError('auth/popup-blocked'));
    fa.signInWithRedirect.mockResolvedValue(undefined);
    expect(await setup().service.signInWithGoogle()).toBeNull();
    expect(fa.signInWithRedirect).toHaveBeenCalledTimes(1);
  });

  it.each(['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled'])(
    'cancelar (%s) devuelve null sin error',
    async (code) => {
      fa.signInWithPopup.mockRejectedValue(fbError(code));
      expect(await setup().service.signInWithGoogle()).toBeNull();
      expect(fa.signInWithRedirect).not.toHaveBeenCalled();
    },
  );

  it('otro error se mapea a AppError', async () => {
    fa.signInWithPopup.mockRejectedValue(fbError('auth/account-exists-with-different-credential'));
    await expect(setup().service.signInWithGoogle()).rejects.toMatchObject({
      code: 'USE_ORIGINAL_METHOD',
    });
  });
});

describe('registro y login', () => {
  // IDN-A7
  it('normaliza el email y envía la verificación', async () => {
    fa.createUserWithEmailAndPassword.mockResolvedValue({ user });
    fa.sendEmailVerification.mockResolvedValue(undefined);
    await setup().service.registerWithEmail({
      email: '  Atleta@Example.COM ',
      password: 'secreto-123',
      alias: 'Atleta',
    });
    expect(fa.createUserWithEmailAndPassword).toHaveBeenCalledWith(
      expect.anything(),
      'atleta@example.com',
      'secreto-123',
    );
    expect(fa.sendEmailVerification).toHaveBeenCalledWith(user);
    // El alias queda en Auth: si la precarga falla, la sesión lo recupera de ahí.
    expect(fa.updateProfile).toHaveBeenCalledWith(user, { displayName: 'Atleta' });
  });

  it('si falla guardar el alias en Auth, el registro igual resuelve con ese alias', async () => {
    fa.createUserWithEmailAndPassword.mockResolvedValue({ user });
    fa.updateProfile.mockRejectedValue(fbError('auth/network-request-failed'));
    await expect(
      setup().service.registerWithEmail({ email: 'a@b.com', password: 'secreto-123', alias: 'Ab' }),
    ).resolves.toMatchObject({ uid: 'u1', displayName: 'Ab' });
  });

  it('si falla el envío de la verificación, el registro igual resuelve', async () => {
    fa.createUserWithEmailAndPassword.mockResolvedValue({ user });
    fa.sendEmailVerification.mockRejectedValue(fbError('auth/network-request-failed'));
    await expect(
      setup().service.registerWithEmail({ email: 'a@b.com', password: 'secreto-123', alias: 'Ab' }),
    ).resolves.toMatchObject({ uid: 'u1' });
  });

  it('el login normaliza el email y mapea errores', async () => {
    fa.signInWithEmailAndPassword.mockRejectedValue(fbError('auth/invalid-credential'));
    await expect(setup().service.signInWithEmail(' A@B.com', 'x')).rejects.toMatchObject({
      code: 'BAD_CREDENTIALS',
    });
    expect(fa.signInWithEmailAndPassword).toHaveBeenCalledWith(expect.anything(), 'a@b.com', 'x');
  });
});

describe('sendPasswordReset (anti-enumeración)', () => {
  it('resuelve igual si el email no existe', async () => {
    fa.sendPasswordResetEmail.mockRejectedValue(fbError('auth/user-not-found'));
    await expect(setup().service.sendPasswordReset('nadie@example.com')).resolves.toBeUndefined();
  });

  it('los errores de red sí se propagan', async () => {
    fa.sendPasswordResetEmail.mockRejectedValue(fbError('auth/network-request-failed'));
    await expect(setup().service.sendPasswordReset('a@b.com')).rejects.toMatchObject({
      code: 'NETWORK',
    });
  });
});

describe('reauthenticate (002 tech §2)', () => {
  it('con contraseña usa la credencial de email del usuario actual', async () => {
    fa.reauthenticateWithCredential.mockResolvedValue({ user });
    await setup().service.reauthenticate('secreto-123');
    expect(fa.credential).toHaveBeenCalledWith('atleta@example.com', 'secreto-123');
    expect(fa.reauthenticateWithPopup).not.toHaveBeenCalled();
  });

  it('sin contraseña usa Google; cancelar es CANCELLED', async () => {
    fa.reauthenticateWithPopup.mockRejectedValue(fbError('auth/popup-closed-by-user'));
    await expect(setup().service.reauthenticate()).rejects.toMatchObject({ code: 'CANCELLED' });
  });

  it('sin sesión no hay a quién reautenticar', async () => {
    await expect(setup({ currentUser: null }).service.reauthenticate('x')).rejects.toMatchObject({
      code: 'ERROR',
    });
  });
});

describe('signOut y deleteAccount borran los datos locales', () => {
  it('signOut cierra la sesión y después borra la caché local', async () => {
    const calls: string[] = [];
    fa.signOut.mockImplementation(async () => {
      calls.push('signOut');
    });
    const { service, clearLocalData } = setup();
    clearLocalData.mockImplementation(async () => {
      calls.push('clear');
    });
    await service.signOut();
    expect(calls).toEqual(['signOut', 'clear']);
  });

  it('si signOut falla, igual borra la caché local', async () => {
    fa.signOut.mockRejectedValue(fbError('auth/network-request-failed'));
    const { service, clearLocalData } = setup();
    await expect(service.signOut()).rejects.toMatchObject({ code: 'NETWORK' });
    expect(clearLocalData).toHaveBeenCalledTimes(1);
  });

  it('deleteAccount borra la cuenta y la caché local', async () => {
    fa.deleteUser.mockResolvedValue(undefined);
    const { service, clearLocalData } = setup();
    await service.deleteAccount();
    expect(fa.deleteUser).toHaveBeenCalledWith(user);
    expect(clearLocalData).toHaveBeenCalledTimes(1);
  });

  it('deleteAccount con sesión vieja pide reautenticar y no borra nada local', async () => {
    fa.deleteUser.mockRejectedValue(fbError('auth/requires-recent-login'));
    const { service, clearLocalData } = setup();
    await expect(service.deleteAccount()).rejects.toMatchObject({ code: 'REAUTH_REQUIRED' });
    expect(clearLocalData).not.toHaveBeenCalled();
  });
});

describe('onChange', () => {
  it('traduce el usuario de Firebase y null', () => {
    let emit: (u: User | null) => void = () => {};
    const unsubscribe = vi.fn();
    fa.onAuthStateChanged.mockImplementation((_auth, cb) => {
      emit = cb;
      return unsubscribe;
    });
    const seen: unknown[] = [];
    const off = setup().service.onChange((u) => seen.push(u));
    emit(user);
    emit(null);
    expect(seen).toEqual([
      {
        uid: 'u1',
        email: 'atleta@example.com',
        emailVerified: false,
        displayName: 'Atleta',
        provider: 'password',
      },
      null,
    ]);
    off();
    expect(unsubscribe).toHaveBeenCalled();
  });

  // 002 plan, decisión 1: la pantalla de cuenta elige la reautenticación según esto.
  it.each([
    [['google.com'], 'google'],
    [['password'], 'password'],
    [['password', 'google.com'], 'google'],
  ])('proveedores %j → provider %s', (providers, provider) => {
    let emit: (u: User | null) => void = () => {};
    fa.onAuthStateChanged.mockImplementation((_auth, cb) => {
      emit = cb;
      return vi.fn();
    });
    const seen: unknown[] = [];
    setup().service.onChange((u) => seen.push(u));
    emit({ ...user, providerData: providers.map((providerId) => ({ providerId })) } as User);
    expect(seen).toEqual([expect.objectContaining({ provider })]);
  });
});
