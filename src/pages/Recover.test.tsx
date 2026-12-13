import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AppError } from '../domain/errors';
import { FakeAuthService } from '../test/fakes';
import { renderAuthPage } from '../test/renderAuthPage';
import { Recover } from './Recover';

function setup(auth = new FakeAuthService(null)) {
  const view = renderAuthPage(<Recover />, auth);
  return { ...view, user: userEvent.setup() };
}

const send = () => screen.getByRole('button', { name: 'Enviar instrucciones' });

describe('Recuperación (IDN-A4, IDN-A15, IDN-A17)', () => {
  it('muestra los textos literales de la spec', () => {
    setup();
    expect(screen.getByRole('heading', { level: 1, name: 'Recuperá tu contraseña' })).toBeVisible();
    expect(screen.getByText('Te mandamos un link para elegir una nueva.')).toBeVisible();
    expect(screen.getByLabelText('Email')).toHaveAttribute('autocomplete', 'username');
    expect(send()).toHaveAttribute('type', 'submit');
    expect(screen.getByRole('link', { name: 'Volver a iniciar sesión' })).toHaveAttribute(
      'href',
      '/login',
    );
  });

  it('email inválido muestra el error bajo el campo sin llamar al servicio', async () => {
    const { auth, user } = setup();
    const spy = vi.spyOn(auth, 'sendPasswordReset');
    await user.type(screen.getByLabelText('Email'), 'no-es-email');
    await user.click(send());
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Ingresá un email válido');
    expect(spy).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Email')).toHaveFocus();
  });

  // El servicio resuelve igual exista o no la cuenta (DATA-4): la pantalla no puede distinguirlos.
  it.each(['existe@mail.com', 'no-existe@mail.com'])(
    '%s → la misma pantalla «Revisá tu correo»',
    async (email) => {
      const { auth, user } = setup();
      const spy = vi.spyOn(auth, 'sendPasswordReset');
      await user.type(screen.getByLabelText('Email'), ` ${email.toUpperCase()} `);
      await user.click(send());
      expect(
        await screen.findByRole('heading', { level: 1, name: 'Revisá tu correo' }),
      ).toBeVisible();
      expect(
        screen.getByText('Si existe una cuenta con ese email, te enviamos las instrucciones.'),
      ).toBeVisible();
      expect(screen.getByRole('link', { name: 'Volver a iniciar sesión' })).toHaveAttribute(
        'href',
        '/login',
      );
      expect(screen.queryByLabelText('Email')).toBeNull();
      expect(spy).toHaveBeenCalledWith(email);
    },
  );

  it('al pasar a «Revisá tu correo» el foco va al título (deuda de FE-1)', async () => {
    const { user } = setup();
    await user.type(screen.getByLabelText('Email'), 'ana@mail.com');
    await user.click(send());
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Revisá tu correo' }),
    ).toHaveFocus();
  });

  // OFF-A6
  it('sin red muestra el mensaje y sigue en el formulario', async () => {
    const { auth, user } = setup();
    vi.spyOn(auth, 'sendPasswordReset').mockRejectedValue(new AppError('NETWORK'));
    await user.type(screen.getByLabelText('Email'), 'ana@mail.com');
    await user.click(send());
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Necesitás conexión para esto. Revisá tu señal y probá de nuevo.',
    );
    expect(screen.getByLabelText('Email')).toHaveValue('ana@mail.com');
  });

  it('doble toque envía una sola vez', async () => {
    const { auth, user } = setup();
    const spy = vi.spyOn(auth, 'sendPasswordReset').mockReturnValue(new Promise(() => {}));
    await user.type(screen.getByLabelText('Email'), 'ana@mail.com');
    await user.dblClick(send());
    expect(spy).toHaveBeenCalledTimes(1);
  });
});
