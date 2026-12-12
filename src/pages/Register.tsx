import { type FormEvent, useState } from 'react';
import { Link } from 'react-router';
import { useAuthFlow } from '../app/session';
import { type AuthActionKind, useAuthAction } from '../hooks/useAuthAction';
import { useFocusFirstInvalid } from '../hooks/useFocusFirstInvalid';
import { useIdentity } from '../hooks/useIdentity';
import { AuthLayout } from '../ui/AuthLayout';
import { advanceOnEnter } from '../ui/advanceOnEnter';
import { Button } from '../ui/Button';
import { Field } from '../ui/Field';
import { AuthDivider, GoogleButton } from '../ui/GoogleButton';
import { AuthAlert, emailInputProps } from './authShared';

type Values = { alias: string; email: string; password: string; confirm: string };

// 001 IDN-A1, A3, A5–A8, A17, A18. La navegación al entrar la hace RequireGuest.
export function Register() {
  const identity = useIdentity();
  const { redirectError, clearRedirectError } = useAuthFlow();
  const action = useAuthAction();
  const formRef = useFocusFirstInvalid(action.fields);
  const [values, setValues] = useState<Values>({ alias: '', email: '', password: '', confirm: '' });
  const error = action.error ?? redirectError;

  const set = (key: keyof Values) => (event: { target: { value: string } }) =>
    setValues((current) => ({ ...current, [key]: event.target.value }));

  const start = (kind: AuthActionKind, work: () => Promise<unknown>) => {
    clearRedirectError();
    return action.run(kind, work);
  };

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void start('email', () => identity.register(values));
  }

  return (
    <AuthLayout
      title="Creá tu cuenta"
      subtitle="Tus RMs guardados en la nube, en todos tus dispositivos."
      footer={
        <>
          ¿Ya tenés cuenta?{' '}
          <Link className="bv-link" to="/login">
            Iniciá sesión
          </Link>
        </>
      }
    >
      <div className="bv-auth__body">
        <AuthAlert error={error} />
        <GoogleButton
          loading={action.busy === 'google'}
          disabled={action.busy === 'email'}
          onClick={() => void start('google', identity.signInWithGoogle)}
        />
        <AuthDivider />
        <form
          ref={formRef}
          className="bv-auth__form"
          noValidate
          onSubmit={handleSubmit}
          onKeyDown={advanceOnEnter}
        >
          <Field label="Alias" hint="Así te mostramos en la app." error={action.fields.alias}>
            {(control) => (
              <input
                {...control}
                type="text"
                name="alias"
                autoComplete="nickname"
                enterKeyHint="next"
                required
                value={values.alias}
                onChange={set('alias')}
              />
            )}
          </Field>
          <Field label="Email" error={action.fields.email}>
            {(control) => (
              <input
                {...control}
                {...emailInputProps}
                enterKeyHint="next"
                value={values.email}
                onChange={set('email')}
              />
            )}
          </Field>
          <Field label="Contraseña" hint="Mínimo 8 caracteres." error={action.fields.password}>
            {(control) => (
              <input
                {...control}
                type="password"
                name="password"
                autoComplete="new-password"
                enterKeyHint="next"
                required
                value={values.password}
                onChange={set('password')}
              />
            )}
          </Field>
          <Field label="Repetí la contraseña" error={action.fields.confirm}>
            {(control) => (
              <input
                {...control}
                type="password"
                name="confirm"
                autoComplete="new-password"
                enterKeyHint="go"
                required
                value={values.confirm}
                onChange={set('confirm')}
              />
            )}
          </Field>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            full
            loading={action.busy === 'email'}
            disabled={action.busy === 'google'}
          >
            Crear cuenta
          </Button>
        </form>
      </div>
    </AuthLayout>
  );
}
