import { type FormEvent, useState } from 'react';
import { Link } from 'react-router';
import { useAuthAction } from '../hooks/useAuthAction';
import { useFocusFirstInvalid } from '../hooks/useFocusFirstInvalid';
import { useIdentity } from '../hooks/useIdentity';
import { AuthLayout } from '../ui/AuthLayout';
import { Button } from '../ui/Button';
import { ButtonLink } from '../ui/ButtonLink';
import { Field } from '../ui/Field';
import { AuthAlert, emailInputProps } from './authShared';

// 001 IDN-A4, A15, A17, A18. Mismo resultado exista o no la cuenta (sin enumeración).
export function Recover() {
  const identity = useIdentity();
  const action = useAuthAction();
  const formRef = useFocusFirstInvalid(action.fields);
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void action.run('email', async () => {
      await identity.sendPasswordReset({ email });
      setSent(true);
    });
  }

  if (sent) {
    return (
      <AuthLayout
        title="Revisá tu correo"
        focusTitle
        subtitle="Si existe una cuenta con ese email, te enviamos las instrucciones."
      >
        <ButtonLink to="/login" variant="primary" size="lg" full>
          Volver a iniciar sesión
        </ButtonLink>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Recuperá tu contraseña"
      subtitle="Te mandamos un link para elegir una nueva."
      footer={
        <Link className="bv-link" to="/login">
          Volver a iniciar sesión
        </Link>
      }
    >
      <div className="bv-auth__body">
        <AuthAlert error={action.error} />
        <form ref={formRef} className="bv-auth__form" noValidate onSubmit={handleSubmit}>
          <Field label="Email" error={action.fields.email}>
            {(control) => (
              <input
                {...control}
                {...emailInputProps}
                enterKeyHint="send"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            )}
          </Field>
          <Button type="submit" variant="primary" size="lg" full loading={action.busy === 'email'}>
            Enviar instrucciones
          </Button>
        </form>
      </div>
    </AuthLayout>
  );
}
