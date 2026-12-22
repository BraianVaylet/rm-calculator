import { type FormEvent, useState } from 'react';
import type { SessionUser } from '../app/session';
import { useAction } from '../hooks/useAction';
import { useFocusFirstInvalid } from '../hooks/useFocusFirstInvalid';
import { Alert } from '../ui/Alert';
import { AuthLayout } from '../ui/AuthLayout';
import { Button } from '../ui/Button';
import { Field } from '../ui/Field';
import { AccountActions } from './accountShared';

type AccessCodeProps = {
  user: SessionUser;
  /** Comentario del profe, si escribió uno. */
  message: string | null;
  onRedeem: (code: string) => Promise<void>;
};

/** Spec 016 (ACC-A3, A4): la ve quien no cargó el código vigente, en lugar de la app. */
export function AccessCode({ user, message, onRedeem }: AccessCodeProps) {
  const { busy, error, fields, run } = useAction<'redeem'>();
  const formRef = useFocusFirstInvalid(fields);
  const [code, setCode] = useState('');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run('redeem', () => onRedeem(code));
  }

  return (
    <AuthLayout
      title="Código de acceso"
      subtitle="Para usar la app necesitás el código del box. Se carga una sola vez, hasta que tu profe publique otro."
      focusTitle
    >
      <div className="bv-auth__body">
        {message && (
          <div className="bv-note">
            <p>{message}</p>
          </div>
        )}
        {error && <Alert announce>{error.message}</Alert>}
        <form ref={formRef} className="bv-auth__form" noValidate onSubmit={handleSubmit}>
          <Field label="Código" error={fields.code}>
            {(control) => (
              <input
                {...control}
                type="text"
                name="access-code"
                autoComplete="off"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="go"
                required
                value={code}
                onChange={(event) => setCode(event.target.value)}
              />
            )}
          </Field>
          <Button type="submit" variant="primary" size="lg" full loading={busy === 'redeem'}>
            Entrar
          </Button>
        </form>
        <AccountActions user={user} />
      </div>
    </AuthLayout>
  );
}
