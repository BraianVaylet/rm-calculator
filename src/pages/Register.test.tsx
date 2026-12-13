import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AppError } from '../domain/errors';
import { todayLocal } from '../domain/format';
import { FakeAuthService } from '../test/fakes';
import { renderAuthPage } from '../test/renderAuthPage';
import { Register } from './Register';

function setup(auth = new FakeAuthService(null)) {
  const view = renderAuthPage(<Register />, auth);
  return { ...view, user: userEvent.setup() };
}

const submit = () => screen.getByRole('button', { name: 'Crear cuenta' });

async function fill(
  user: ReturnType<typeof userEvent.setup>,
  values: { alias?: string; email?: string; password?: string; confirm?: string },
) {
  if (values.alias) await user.type(screen.getByLabelText('Alias'), values.alias);
  if (values.email) await user.type(screen.getByLabelText('Email'), values.email);
  if (values.password) await user.type(screen.getByLabelText('Contraseña'), values.password);
  if (values.confirm)
    await user.type(screen.getByLabelText('Repetí la contraseña'), values.confirm);
}

describe('Registro (IDN-A3, IDN-A5, IDN-A6)', () => {
  it('muestra los textos y ayudas literales de la spec', () => {
    setup();
    expect(screen.getByRole('heading', { level: 1, name: 'Creá tu cuenta' })).toBeVisible();
    expect(
      screen.getByText('Tus RMs guardados en la nube, en todos tus dispositivos.'),
    ).toBeVisible();
    expect(screen.getByLabelText('Alias')).toHaveAccessibleDescription(
      'Así te mostramos en la app.',
    );
    expect(screen.getByLabelText('Contraseña')).toHaveAccessibleDescription('Mínimo 8 caracteres.');
    expect(screen.getByLabelText('Repetí la contraseña')).toHaveAttribute(
      'autocomplete',
      'new-password',
    );
    expect(screen.getByLabelText('Contraseña')).toHaveAttribute('autocomplete', 'new-password');
    expect(screen.getByRole('button', { name: 'Continuar con Google' })).toBeVisible();
    expect(screen.getByText(/¿Ya tenés cuenta\?/)).toBeVisible();
    expect(screen.getByRole('link', { name: 'Iniciá sesión' })).toHaveAttribute('href', '/login');
  });

  it('enviar vacío muestra todos los errores a la vez, bajo cada campo', async () => {
    const { auth, user } = setup();
    const spy = vi.spyOn(auth, 'registerWithEmail');
    await user.click(submit());
    expect(screen.getByLabelText('Alias')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Ingresá un email válido');
    expect(screen.getByLabelText('Contraseña')).toHaveAccessibleDescription(
      'Entre 8 y 128 caracteres',
    );
    expect(screen.queryByRole('alert')).toBeNull();
    expect(spy).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Alias')).toHaveFocus();
  });

  it('contraseñas distintas → «Las contraseñas no coinciden» bajo la segunda', async () => {
    const { user } = setup();
    await fill(user, {
      alias: 'Braian',
      email: 'braian@mail.com',
      password: 'secreta123',
      confirm: 'secreta124',
    });
    await user.click(submit());
    expect(screen.getByLabelText('Repetí la contraseña')).toHaveAccessibleDescription(
      'Las contraseñas no coinciden',
    );
    expect(screen.getByLabelText('Contraseña')).not.toHaveAttribute('aria-invalid');
    expect(screen.getByLabelText('Repetí la contraseña')).toHaveFocus();
  });

  it('registro válido crea la cuenta y la precarga con el alias tipeado (IDN-A8)', async () => {
    const { auth, repositories, user } = setup();
    const register = vi.spyOn(auth, 'registerWithEmail');
    const seed = vi.spyOn(repositories.account, 'ensureSeeded');
    await fill(user, {
      alias: 'Braian',
      email: 'Braian@Mail.com',
      password: 'secreta123',
      confirm: 'secreta123',
    });
    await user.click(submit());
    expect(register).toHaveBeenCalledWith({
      alias: 'Braian',
      email: 'braian@mail.com',
      password: 'secreta123',
    });
    expect(seed).toHaveBeenCalledWith('u1', 'Braian', todayLocal());
  });

  it('email ya registrado → banner con links a iniciar sesión y recuperar', async () => {
    const { auth, user } = setup();
    vi.spyOn(auth, 'registerWithEmail').mockRejectedValue(new AppError('EMAIL_TAKEN'));
    await fill(user, {
      alias: 'Braian',
      email: 'braian@mail.com',
      password: 'secreta123',
      confirm: 'secreta123',
    });
    await user.click(submit());
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Ya existe una cuenta con ese email.');
    expect(within(alert).getByRole('link', { name: 'Iniciar sesión' })).toHaveAttribute(
      'href',
      '/login',
    );
    expect(within(alert).getByRole('link', { name: 'Recuperar contraseña' })).toHaveAttribute(
      'href',
      '/recover',
    );
  });

  it('OFF-A6: sin conexión lo dice en el banner y sigue en el formulario', async () => {
    const { auth, user } = setup();
    vi.spyOn(auth, 'registerWithEmail').mockRejectedValue(new AppError('NETWORK'));
    await fill(user, {
      alias: 'Braian',
      email: 'braian@mail.com',
      password: 'secreta123',
      confirm: 'secreta123',
    });
    await user.click(submit());
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Necesitás conexión para esto. Revisá tu señal y probá de nuevo.',
    );
    expect(submit()).toBeEnabled();
  });

  it('el error de la vuelta del redirect de Google se muestra en el banner', async () => {
    const auth = new FakeAuthService(null);
    auth.redirectResult = new AppError('NETWORK');
    setup(auth);
    expect(await screen.findByRole('alert')).toHaveTextContent('Necesitás conexión para esto.');
  });

  it('Enter en cada campo pasa al siguiente sin enviar (deuda de FE-1)', async () => {
    const { auth, user } = setup();
    const spy = vi.spyOn(auth, 'registerWithEmail');
    await user.type(screen.getByLabelText('Alias'), 'Ana{Enter}');
    expect(screen.getByLabelText('Email')).toHaveFocus();
    await user.keyboard('ana@mail.com{Enter}');
    expect(screen.getByLabelText('Contraseña')).toHaveFocus();
    await user.keyboard('secreta123{Enter}');
    expect(screen.getByLabelText('Repetí la contraseña')).toHaveFocus();
    expect(spy).not.toHaveBeenCalled();
    // Ningún envío a medias: no hay campos marcados con error.
    expect(document.querySelector('[aria-invalid="true"]')).toBeNull();
  });

  it('doble toque en «Crear cuenta» crea una sola cuenta', async () => {
    const { auth, user } = setup();
    const spy = vi.spyOn(auth, 'registerWithEmail').mockReturnValue(new Promise(() => {}));
    await fill(user, {
      alias: 'Braian',
      email: 'braian@mail.com',
      password: 'secreta123',
      confirm: 'secreta123',
    });
    await user.dblClick(submit());
    expect(spy).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Continuar con Google' })).toBeDisabled();
  });
});
