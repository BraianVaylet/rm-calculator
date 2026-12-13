import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AppError } from '../domain/errors';
import { FakeAuthService } from '../test/fakes';
import { renderAuthPage } from '../test/renderAuthPage';
import { Login } from './Login';

function setup(auth = new FakeAuthService(null)) {
  const view = renderAuthPage(<Login />, auth);
  return { ...view, user: userEvent.setup() };
}

async function fill(user: ReturnType<typeof userEvent.setup>, email: string, password: string) {
  await user.type(screen.getByLabelText('Email'), email);
  await user.type(screen.getByLabelText('Contraseña'), password);
}

describe('Login (IDN-A1, IDN-A2)', () => {
  it('muestra los textos literales de la spec', () => {
    setup();
    expect(screen.getByRole('heading', { level: 1, name: 'Iniciá sesión' })).toBeVisible();
    expect(screen.getByText('Tus RMs y cargas, listos para entrenar.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Entrar' })).toHaveAttribute('type', 'submit');
    expect(screen.getByRole('link', { name: 'Olvidé mi contraseña' })).toHaveAttribute(
      'href',
      '/recover',
    );
    expect(screen.getByText(/¿No tenés cuenta\?/)).toBeVisible();
    expect(screen.getByRole('link', { name: 'Creá una' })).toHaveAttribute('href', '/register');
  });

  it('Google va arriba, después el divisor y después el formulario', () => {
    setup();
    const google = screen.getByRole('button', { name: 'Continuar con Google' });
    const divider = screen.getByText('o con tu email');
    const email = screen.getByLabelText('Email');
    expect(google.compareDocumentPosition(divider) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(divider.compareDocumentPosition(email) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('los campos ayudan al autocompletado', () => {
    setup();
    const email = screen.getByLabelText('Email');
    expect(email).toHaveAttribute('type', 'email');
    expect(email).toHaveAttribute('autocomplete', 'username');
    expect(email).toHaveAttribute('name', 'email');
    expect(email).toHaveAttribute('spellcheck', 'false');
    expect(email).toBeRequired();
    const password = screen.getByLabelText('Contraseña');
    expect(password).toHaveAttribute('type', 'password');
    expect(password).toHaveAttribute('autocomplete', 'current-password');
    expect(password).toBeRequired();
  });

  it('enviar vacío muestra los errores bajo cada campo sin llamar al servicio', async () => {
    const { auth, user } = setup();
    const spy = vi.spyOn(auth, 'signInWithEmail');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Ingresá un email válido');
    expect(screen.getByLabelText('Contraseña')).toHaveAccessibleDescription(
      'Ingresá tu contraseña',
    );
    expect(spy).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Email')).toHaveFocus();
  });

  // IDN-A12, IDN-A13 y OFF-A6
  it.each([
    ['BAD_CREDENTIALS', 'Email o contraseña incorrectos.'],
    ['RATE_LIMITED', 'Demasiados intentos. Esperá unos minutos.'],
    ['NETWORK', 'Necesitás conexión para esto. Revisá tu señal y probá de nuevo.'],
  ] as const)('%s → «%s» en el banner', async (code, message) => {
    const { auth, user } = setup();
    vi.spyOn(auth, 'signInWithEmail').mockRejectedValue(new AppError(code));
    await fill(user, 'ana@mail.com', 'secreta123');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
  });

  it('Enter en el email pasa a la contraseña sin enviar (deuda de FE-1)', async () => {
    const { auth, user } = setup();
    const spy = vi.spyOn(auth, 'signInWithEmail');
    await user.type(screen.getByLabelText('Email'), 'ana@mail.com{Enter}');
    expect(screen.getByLabelText('Contraseña')).toHaveFocus();
    expect(spy).not.toHaveBeenCalled();
    expect(screen.queryByText('Ingresá tu contraseña')).toBeNull();
  });

  it('Enter + clic en el mismo envío llaman una sola vez (IDN-A18)', async () => {
    const { auth, user } = setup();
    const spy = vi.spyOn(auth, 'signInWithEmail').mockReturnValue(new Promise(() => {}));
    await fill(user, 'ana@mail.com', 'secreta123{Enter}');
    await user.click(screen.getByRole('button', { name: /Entrar/ }));
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('durante la acción todos los botones quedan deshabilitados y el spinner va solo en el activo', async () => {
    const { auth, user, container } = setup();
    vi.spyOn(auth, 'signInWithEmail').mockReturnValue(new Promise(() => {}));
    await fill(user, 'ana@mail.com', 'secreta123');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));
    const submit = screen.getByRole('button', { name: /Entrar/ });
    expect(submit).toHaveAttribute('aria-disabled', 'true');
    expect(within(submit).getByText('Entrar')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Continuar con Google' })).toBeDisabled();
    expect(container.querySelectorAll('.bv-spinner')).toHaveLength(1);
    expect(submit.querySelector('.bv-spinner')).not.toBeNull();
  });

  it.each([
    ['devuelve null', () => Promise.resolve(null)],
    ['rechaza CANCELLED', () => Promise.reject(new AppError('CANCELLED'))],
  ])('cancelar Google (%s) vuelve sin mensaje (IDN-A11)', async (_, result) => {
    const { auth, user } = setup();
    vi.spyOn(auth, 'signInWithGoogle').mockImplementation(result);
    await user.click(screen.getByRole('button', { name: 'Continuar con Google' }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('button', { name: 'Continuar con Google' })).toBeEnabled();
  });

  it('el error de la vuelta del redirect se muestra en el banner', async () => {
    const auth = new FakeAuthService(null);
    auth.redirectResult = new AppError('USE_ORIGINAL_METHOD');
    setup(auth);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Ya tenés una cuenta con ese email. Entrá con el método que usaste al registrarte.',
    );
  });

  it('un nuevo envío limpia el banner anterior', async () => {
    const { auth, user } = setup();
    const spy = vi
      .spyOn(auth, 'signInWithEmail')
      .mockRejectedValueOnce(new AppError('BAD_CREDENTIALS'))
      .mockReturnValueOnce(new Promise(() => {}));
    await fill(user, 'ana@mail.com', 'secreta123');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByRole('alert')).toBeVisible();
    await act(() => user.click(screen.getByRole('button', { name: 'Entrar' })));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(spy).toHaveBeenCalledTimes(2);
  });
});
