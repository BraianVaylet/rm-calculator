import { type FormEvent, useEffect, useId, useRef, useState } from 'react';
import { type SessionUser, useAuthFlow } from '../app/session';
import { useRepositories } from '../data/RepositoriesContext';
import { type AccountDeletion, useAccountDeletion } from '../hooks/useAccountDeletion';
import { useAction } from '../hooks/useAction';
import { usePendingWrites } from '../hooks/usePendingWrites';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Field } from '../ui/Field';
import { Modal } from '../ui/Modal';

/**
 * «Cerrar sesión» y «Eliminar cuenta» con sus diálogos (spec 002). Los comparten «Tu cuenta»
 * y la pantalla del código de acceso, de donde también hay que poder salir (ACC-A3).
 */
export function AccountActions({ user }: { user: SessionUser }) {
  const { auth } = useRepositories();
  const { endSession } = useAuthFlow();
  const { count } = usePendingWrites();
  const blocked = count > 0;
  const logout = useAction<'logout'>();
  const [askLogout, setAskLogout] = useState(false);
  const deletion = useAccountDeletion(user, blocked);
  const deleteHintId = useId();
  const error = logout.error ?? deletion.error;

  const signOut = () => logout.run('logout', () => endSession(() => auth.signOut()));

  return (
    <>
      {error && <Alert announce>{error.message}</Alert>}

      <Button
        full
        loading={logout.busy === 'logout' && !askLogout}
        onClick={() => (blocked ? setAskLogout(true) : void signOut())}
      >
        Cerrar sesión
      </Button>

      {/* USO-A18: casi nadie lo busca, así que no es lo que más resalta. */}
      <div className="bv-account__delete">
        <button
          type="button"
          className="bv-link"
          data-tone="danger"
          aria-describedby={deleteHintId}
          aria-disabled={blocked ? true : undefined}
          onClick={deletion.ask}
        >
          Eliminar cuenta
        </button>
        <p className="caption bv-account__hint" id={deleteHintId}>
          {blocked
            ? 'Esperá a que se sincronicen tus cambios para poder eliminarla.'
            : 'Se borran tu cuenta y todos tus RMs.'}
        </p>
      </div>

      <ConfirmDialog
        open={askLogout}
        title="¿Cerrar sesión?"
        message="Tenés cambios sin sincronizar. Si cerrás sesión sin conexión se van a perder."
        confirmLabel="Cerrar sesión igual"
        loading={logout.busy === 'logout'}
        onConfirm={() => void signOut()}
        onCancel={() => setAskLogout(false)}
      />
      <ConfirmDialog
        open={deletion.step === 'confirm'}
        title="¿Eliminar tu cuenta?"
        message="Se van a borrar tu cuenta y todos tus datos. No se puede deshacer."
        confirmLabel="Eliminar cuenta"
        loading={deletion.busy}
        onConfirm={deletion.confirm}
        onCancel={deletion.cancel}
      />
      <PasswordModal deletion={deletion} />
    </>
  );
}

/** «Confirmá que sos vos» (CTA-A6): el error de la contraseña queda adentro. */
function PasswordModal({ deletion }: { deletion: AccountDeletion }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const textId = useId();
  const { attempt } = deletion;

  useEffect(() => {
    if (attempt > 0) inputRef.current?.focus();
  }, [attempt]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    deletion.submitPassword();
  }

  return (
    <Modal
      open={deletion.step === 'password'}
      title="Confirmá que sos vos"
      onClose={deletion.cancel}
      dismissible={!deletion.busy}
      descriptionId={textId}
    >
      <form className="bv-stack" noValidate onSubmit={handleSubmit}>
        <p className="bv-modal__text" id={textId}>
          Por seguridad, ingresá tu contraseña para eliminar la cuenta.
        </p>
        {deletion.modalError && <Alert announce>{deletion.modalError.message}</Alert>}
        <Field label="Contraseña" error={deletion.passwordError}>
          {(control) => (
            <input
              {...control}
              ref={inputRef}
              data-autofocus
              type="password"
              name="password"
              autoComplete="current-password"
              value={deletion.password}
              onChange={(event) => deletion.setPassword(event.target.value)}
            />
          )}
        </Field>
        <div className="bv-modal__actions">
          <Button
            full
            aria-disabled={deletion.busy ? true : undefined}
            onClick={deletion.busy ? undefined : deletion.cancel}
          >
            Cancelar
          </Button>
          <Button type="submit" variant="danger" full loading={deletion.busy}>
            Confirmar y eliminar
          </Button>
        </div>
      </form>
    </Modal>
  );
}
