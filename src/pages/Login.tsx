import { type FormEvent, useState } from 'react';
import { Link } from 'react-router';
import { useAuthFlow } from '../app/session';
import { BRAND } from '../domain/brand';
import { type AuthActionKind, useAuthAction } from '../hooks/useAuthAction';
import { useFocusFirstInvalid } from '../hooks/useFocusFirstInvalid';
import { useIdentity } from '../hooks/useIdentity';
import { AuthLayout } from '../ui/AuthLayout';
import { advanceOnEnter } from '../ui/advanceOnEnter';
import { Button } from '../ui/Button';
import { Field } from '../ui/Field';
import { AuthDivider, GoogleButton } from '../ui/GoogleButton';
import { AuthAlert, emailInputProps } from './authShared';

// 001 IDN-A1, A2, A11–A13, A17, A18. La navegación al entrar la hace RequireGuest.
export function Login() {
  const identity = useIdentity();
  const { redirectError, clearRedirectError } = useAuthFlow();
  const action = useAuthAction();
  const formRef = useFocusFirstInvalid(action.fields);
  const [values, setValues] = useState({ email: '', password: '' });
  const error = action.error ?? redirectError;

  const start = (kind: AuthActionKind, work: () => Promise<unknown>) => {
    clearRedirectError();
    return action.run(kind, work);
  };

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void start('email', () => identity.signInWithEmail(values));
  }

  return (
    <AuthLayout
      title="Iniciá sesión"
      subtitle={BRAND.tagline}
      footer={
        <>
          ¿No tenés cuenta?{' '}
          <Link className="bv-link" to="/register">
            Creá una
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
          <Field label="Email" error={action.fields.email}>
            {(control) => (
              <input
                {...control}
                {...emailInputProps}
                enterKeyHint="next"
                value={values.email}
                onChange={(event) => setValues({ ...values, email: event.target.value })}
              />
            )}
          </Field>
          <Field label="Contraseña" error={action.fields.password}>
            {(control) => (
              <input
                {...control}
                type="password"
                name="password"
                autoComplete="current-password"
                enterKeyHint="go"
                required
                value={values.password}
                onChange={(event) => setValues({ ...values, password: event.target.value })}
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
            Entrar
          </Button>
          <p className="bv-auth__aside">
            <Link className="bv-link" to="/recover">
              Olvidé mi contraseña
            </Link>
          </p>
        </form>
      </div>
    </AuthLayout>
  );
}
