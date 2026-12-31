import { type FormEvent, type ReactNode, useId, useState } from 'react';
import { type SessionUser, useAuthFlow, useSession } from '../app/session';
import { supportPhone } from '../app/support';
import { APP_VERSION } from '../app/version';
import { BOX } from '../domain/brand';
import { supportWhatsAppUrl } from '../domain/support';
import { useAction } from '../hooks/useAction';
import { useFocusFirstInvalid } from '../hooks/useFocusFirstInvalid';
import { AccentPicker } from '../ui/AccentPicker';
import { ActionRow } from '../ui/ActionRow';
import { Alert } from '../ui/Alert';
import { BoxLogo } from '../ui/BoxLogo';
import { Button } from '../ui/Button';
import { Field } from '../ui/Field';
import { IconButton } from '../ui/IconButton';
import { Icon } from '../ui/Icons';
import { Modal } from '../ui/Modal';
import { PageHeader } from '../ui/PageHeader';
import { Screen } from '../ui/Screen';
import { ShareApp } from '../ui/ShareApp';
import { ThemeToggle } from '../ui/ThemeToggle';
import { AccountActions } from './accountShared';

// Spec 002: ver la cuenta, cerrar sesión y eliminarla, y compartir la app (015 y 019); el admin
// también maneja el código de acceso (016). Agrupada por tema (CTA-A13). RequireAuth garantiza la sesión.
export function AccountPage() {
  const session = useSession();
  if (session.status !== 'signedIn') return null;
  return <AccountScreen user={session.user} />;
}

function AccountScreen({ user }: { user: SessionUser }) {
  return (
    <Screen
      boxLogo={false}
      header={<PageHeader title="Tu cuenta" back={{ to: '/', label: 'Volver a Ejercicios' }} />}
    >
      <section className="bv-card bv-identity" aria-label="Datos de la cuenta">
        <div className="bv-identity__head">
          <p className="title-lg bv-identity__alias">{user.alias}</p>
          <EditAlias alias={user.alias} />
        </div>
        {user.email && <p className="bv-identity__email">{user.email}</p>}
      </section>

      {user.isAdmin && (
        <Group title="Administración">
          <div className="bv-actions">
            <ActionRow
              icon="lock"
              title="Código de acceso"
              hint="Publicalo y mirá quién lo cargó."
              to="/cuenta/codigo"
            />
            <ShareApp audience="admin" />
          </div>
        </Group>
      )}

      {/* USO-A13: antes estaban en el encabezado, en todas las pantallas. */}
      <Group title="Apariencia">
        <div className="bv-stack bv-stack--form">
          <AccentPicker />
          <ThemeToggle />
        </div>
      </Group>

      <Group title={<BoxLogo size="lg" />}>
        <div className="bv-box-notice">
          <h3 className="bv-box-notice__title">Aplicación de uso exclusivo</h3>
          <p>
            Esta aplicación es para uso exclusivo de los atletas que entrenan en {BOX.name}. La
            plataforma se reserva el derecho de admisión.
          </p>
          <p>Administrada por {BOX.admin}.</p>
        </div>
        <div className="bv-actions">
          {/* COM-A1: solo con el rol confirmado; al admin no le aparece y se le va. */}
          {user.roleKnown && !user.isAdmin && <ShareApp audience="athlete" />}
          <ActionRow
            icon="instagram"
            title="Instagram"
            hint={BOX.instagram.handle}
            href={BOX.instagram.url}
            newTab
          />
          <ActionRow
            icon="globe"
            title={BOX.program.name}
            hint={BOX.program.host}
            href={BOX.program.url}
            newTab
          />
        </div>
      </Group>

      <Help />

      <AccountActions user={user} />

      <p className="caption bv-account__version">Versión {APP_VERSION}</p>
    </Screen>
  );
}

/**
 * CTA-A15. Un botón y no un link: el destino de un link se ve al mantenerlo apretado, y el
 * número no se muestra.
 */
function Help() {
  const phone = supportPhone();
  if (!phone) return null;
  return (
    <Group title="Ayuda">
      <div className="bv-actions">
        <ActionRow
          icon="message-circle"
          title="WhatsApp"
          hint="Consulta técnica por chat directo."
          onClick={() =>
            window.open(
              supportWhatsAppUrl(phone, { version: APP_VERSION }),
              '_blank',
              'noopener,noreferrer',
            )
          }
          newTab
        />
      </div>
    </Group>
  );
}

/** Card de un tema, nombrada por su título. */
function Group({ title, children }: { title: ReactNode; children: ReactNode }) {
  const id = useId();
  return (
    <section className="bv-card bv-group" aria-labelledby={id}>
      <h2 className="bv-card__title" id={id}>
        {title}
      </h2>
      {children}
    </section>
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
