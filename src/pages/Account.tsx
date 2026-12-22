import { type FormEvent, useEffect, useId, useRef, useState } from 'react';
import { type SessionUser, useAuthFlow, useSession } from '../app/session';
import { APP_VERSION } from '../app/version';
import { useRepositories } from '../data/RepositoriesContext';
import { type AccountDeletion, useAccountDeletion } from '../hooks/useAccountDeletion';
import { useAction } from '../hooks/useAction';
import { usePendingWrites } from '../hooks/usePendingWrites';
import { AccentPicker } from '../ui/AccentPicker';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Field } from '../ui/Field';
import { Modal } from '../ui/Modal';
import { PageHeader } from '../ui/PageHeader';
import { Screen } from '../ui/Screen';
import { ShareApp } from '../ui/ShareApp';
import { ThemeToggle } from '../ui/ThemeToggle';

// Spec 002: ver la cuenta, cerrar sesión y eliminarla; el admin también comparte la app (015). Layout compuesto con
// piezas existentes (002 plan, decisión 9). RequireAuth garantiza la sesión.
export function AccountPage() {
  const session = useSession();
  if (session.status !== 'signedIn') return null;
  return <AccountScreen user={session.user} />;
}

function AccountScreen({ user }: { user: SessionUser }) {
  const { auth } = useRepositories();
  const { endSession } = useAuthFlow();
  const { count } = usePendingWrites();
  const blocked = count > 0;
  const logout = useAction<'logout'>();
  const [askLogout, setAskLogout] = useState(false);
  const deletion = useAccountDeletion(user, blocked);
  const appearanceId = useId();
  const deleteHintId = useId();
  const banner = logout.error ?? deletion.error;

  const signOut = () => logout.run('logout', () => endSession(() => auth.signOut()));

  return (
    <Screen
      header={<PageHeader title="Tu cuenta" back={{ to: '/', label: 'Volver a Ejercicios' }} />}
    >
      {banner && <Alert announce>{banner.message}</Alert>}

      <section className="bv-card bv-identity" aria-label="Datos de la cuenta">
        <p className="title-lg bv-identity__alias">{user.alias}</p>
        {user.email && <p className="bv-identity__email">{user.email}</p>}
      </section>

      {/* USO-A13: antes estaban en el encabezado, en todas las pantallas. */}
      <section className="bv-card bv-stack bv-stack--form" aria-labelledby={appearanceId}>
        <h2 className="bv-card__title" id={appearanceId}>
          Apariencia
        </h2>
        <AccentPicker />
        <ThemeToggle />
      </section>

      {user.isAdmin && <ShareApp />}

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

      <p className="caption bv-account__version">Versión {APP_VERSION}</p>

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
    </Screen>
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
