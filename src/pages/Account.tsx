import { type FormEvent, useId, useState } from 'react';
import { type SessionUser, useAuthFlow, useSession } from '../app/session';
import { APP_VERSION } from '../app/version';
import { useAction } from '../hooks/useAction';
import { useFocusFirstInvalid } from '../hooks/useFocusFirstInvalid';
import { AccentPicker } from '../ui/AccentPicker';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { ButtonLink } from '../ui/ButtonLink';
import { Field } from '../ui/Field';
import { IconButton } from '../ui/IconButton';
import { Icon } from '../ui/Icons';
import { Modal } from '../ui/Modal';
import { PageHeader } from '../ui/PageHeader';
import { Screen } from '../ui/Screen';
import { ShareApp } from '../ui/ShareApp';
import { ThemeToggle } from '../ui/ThemeToggle';
import { AccountActions } from './accountShared';

// Spec 002: ver la cuenta, cerrar sesión y eliminarla; el admin también comparte la app (015)
// y maneja el código de acceso (016). Layout compuesto con piezas existentes (002 plan, decisión 9). RequireAuth garantiza la sesión.
export function AccountPage() {
  const session = useSession();
  if (session.status !== 'signedIn') return null;
  return <AccountScreen user={session.user} />;
}

function AccountScreen({ user }: { user: SessionUser }) {
  const appearanceId = useId();

  return (
    <Screen
      header={<PageHeader title="Tu cuenta" back={{ to: '/', label: 'Volver a Ejercicios' }} />}
    >
      <section className="bv-card bv-identity" aria-label="Datos de la cuenta">
        <div className="bv-identity__head">
          <p className="title-lg bv-identity__alias">{user.alias}</p>
          <EditAlias alias={user.alias} />
        </div>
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

      {user.isAdmin && (
        <>
          <ButtonLink full to="/cuenta/codigo">
            Código de acceso
          </ButtonLink>
          <ShareApp />
        </>
      )}

      <AccountActions user={user} />

      <p className="caption bv-account__version">Versión {APP_VERSION}</p>
    </Screen>
  );
}

/** ACC-A15: el alias es lo único que el profe ve de cada atleta, y se puede corregir. */
function EditAlias({ alias }: { alias: string }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <IconButton label="Editar alias" onClick={() => setOpen(true)}>
        <Icon name="pencil" />
      </IconButton>
      <Modal open={open} title="Editar alias" onClose={close}>
        <AliasForm alias={alias} onDone={close} />
      </Modal>
    </>
  );
}

function AliasForm({ alias, onDone }: { alias: string; onDone: () => void }) {
  const { updateAlias } = useAuthFlow();
  const { busy, error, fields, run } = useAction<'alias'>();
  const formRef = useFocusFirstInvalid(fields);
  const [value, setValue] = useState(alias);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run('alias', async () => {
      if (value.trim() !== alias) await updateAlias(value);
      onDone();
    });
  }

  return (
    <form ref={formRef} className="bv-stack bv-stack--form" noValidate onSubmit={handleSubmit}>
      {error && <Alert announce>{error.message}</Alert>}
      <Field label="Alias" hint="Así te mostramos en la app." error={fields.alias}>
        {(control) => (
          <input
            {...control}
            data-autofocus
            type="text"
            name="alias"
            autoComplete="nickname"
            enterKeyHint="done"
            required
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        )}
      </Field>
      <div className="bv-modal__actions">
        <Button full onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" full loading={busy === 'alias'}>
          Guardar
        </Button>
      </div>
    </form>
  );
}
