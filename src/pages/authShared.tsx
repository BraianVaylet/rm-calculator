import type { ComponentProps } from 'react';
import { Link } from 'react-router';
import type { AppError } from '../domain/errors';
import { Alert } from '../ui/Alert';

/** Atributos del campo email en las tres pantallas de identidad (autocompletado y teclado). */
export const emailInputProps = {
  type: 'email',
  name: 'email',
  autoComplete: 'username',
  inputMode: 'email',
  autoCapitalize: 'none',
  spellCheck: false,
  required: true,
} satisfies ComponentProps<'input'>;

/** Banner de error de las pantallas de identidad. EMAIL_TAKEN ofrece las salidas (IDN-A6). */
export function AuthAlert({ error }: { error: AppError | null }) {
  if (!error) return null;
  return (
    <Alert announce>
      {error.message}
      {error.code === 'EMAIL_TAKEN' && (
        <>
          {' '}
          <Link className="bv-link" to="/login">
            Iniciar sesión
          </Link>
          {' · '}
          <Link className="bv-link" to="/recover">
            Recuperar contraseña
          </Link>
        </>
      )}
    </Alert>
  );
}
