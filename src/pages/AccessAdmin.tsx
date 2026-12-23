import { type FormEvent, type RefObject, useEffect, useId, useRef, useState } from 'react';
import { Navigate } from 'react-router';
import { type SessionUser, useSession } from '../app/session';
import type { PublishedAccess } from '../data/ports';
import { useRepositories } from '../data/RepositoriesContext';
import { generateAccessCode } from '../domain/access';
import type { AccessMembers } from '../domain/athletes';
import { formatDaysAgo } from '../domain/format';
import { LIMITS } from '../domain/limits';
import { accessCodeText } from '../domain/share';
import { useAction } from '../hooks/useAction';
import { useAthletes } from '../hooks/useAthletes';
import { useFocusFirstInvalid } from '../hooks/useFocusFirstInvalid';
import { useEnabledCount, usePublishedAccess } from '../hooks/usePublishedAccess';
import { useSavedFlash } from '../hooks/useSavedFlash';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Field } from '../ui/Field';
import { Icon } from '../ui/Icons';
import { Modal } from '../ui/Modal';
import { PageHeader } from '../ui/PageHeader';
import { Screen } from '../ui/Screen';
import { WhatsAppLink } from '../ui/WhatsAppLink';
import { LastUpdate, Loading, ReadError } from './statsShared';

/** `/cuenta/codigo` — el código de acceso del box, para el profe (spec 016, ACC-A9..A12, A16). */
export function AccessAdminPage() {
  const session = useSession();
  if (session.status !== 'signedIn') return null;
  return <AccessAdmin user={session.user} />;
}

function AccessAdmin({ user }: { user: SessionUser }) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  // Cada publicación vuelve a montar lo de abajo: se lee de nuevo y no queda el anterior.
  const [publications, setPublications] = useState(0);

  // El botón que abrió el diálogo se va con él. Recién acá el título se puede enfocar: con el
  // diálogo abierto, el resto de la pantalla está inerte.
  useEffect(() => {
    if (publications > 0) titleRef.current?.focus();
  }, [publications]);

  // ACC-A9. Con el rol todavía sin saber no se decide.
  if (user.roleKnown && !user.isAdmin) return <Navigate to="/cuenta" replace />;

  return (
    <Screen
      header={
        <PageHeader
          titleRef={titleRef}
          title="Código de acceso"
          back={{ to: '/cuenta', label: 'Volver a Tu cuenta' }}
        />
      }
    >
      {user.isAdmin ? (
        <CurrentCode
          key={publications}
          adminUid={user.uid}
          titleRef={titleRef}
          onPublished={() => setPublications((n) => n + 1)}
        />
      ) : (
        <Loading />
      )}
    </Screen>
  );
}

function CurrentCode({
  adminUid,
  titleRef,
  onPublished,
}: {
  adminUid: string;
  titleRef: RefObject<HTMLHeadingElement | null>;
  onPublished: () => void;
}) {
  const { access, error, loading, reload } = usePublishedAccess();
  const [publishing, setPublishing] = useState(false);

  if (error) {
    return <ReadError error={error} retrying={loading} onRetry={reload} titleRef={titleRef} />;
  }
  if (access === undefined) return <Loading />;
  const publishLabel = access ? 'Publicar un código nuevo' : 'Publicar un código';
  return (
    <>
      {access ? (
        <>
          <CodeCard access={access} />
          <WhatsAppLink text={accessCodeText(access)} />
        </>
      ) : (
        <p className="bv-page-hint">
          Todavía no publicaste un código. Cualquiera con el link puede crear una cuenta y entrar.
        </p>
      )}
      <Button
        full
        variant={access ? 'secondary' : 'primary'}
        size={access ? 'md' : 'lg'}
        onClick={() => setPublishing(true)}
      >
        {publishLabel}
      </Button>
      {access && <Members adminUid={adminUid} version={access.version} titleRef={titleRef} />}
      <PublishDialog
        open={publishing}
        title={publishLabel}
        onClose={() => setPublishing(false)}
        onPublished={onPublished}
      />
    </>
  );
}

/** ACC-A10. El código va grande y espaciado: se lee en voz alta o se copia a la pizarra. */
function CodeCard({ access }: { access: PublishedAccess }) {
  const count = useEnabledCount(access.version);
  const [copied, flashCopied] = useSavedFlash();
  // Si el navegador no deja copiar, no se confirma nada: el código sigue a la vista.
  const copy = () => void navigator.clipboard.writeText(access.code).then(flashCopied, () => {});

  return (
    <section className="bv-card bv-access" aria-label="Código vigente">
      <div className="bv-access__head">
        <p className="bv-access__code">{access.code}</p>
        <Button onClick={copy}>
          {copied ? (
            <span className="bv-save-label">
              <Icon name="check" />
              Copiado
            </span>
          ) : (
            'Copiar'
          )}
        </Button>
      </div>
      <p className="caption bv-access__meta">Publicado {formatDaysAgo(access.publishedAt)}</p>
      {count !== undefined && <p className="caption bv-access__meta">{countText(count)}</p>}
      {access.message && <p className="bv-access__message">{access.message}</p>}
    </section>
  );
}

function countText(count: number) {
  if (count === 0) return 'Todavía no lo cargó nadie.';
  return count === 1 ? 'Lo cargó 1 atleta' : `Lo cargaron ${count} atletas`;
}

/** ACC-A12. Plegado: abrirlo usa la lectura del día de «Atletas», que puede no estar hecha. */
function Members({
  adminUid,
  version,
  titleRef,
}: {
  adminUid: string;
  version: number;
  titleRef: RefObject<HTMLHeadingElement | null>;
}) {
  const [open, setOpen] = useState(false);
  const { access, readAt, error, retry, retrying } = useAthletes(open ? adminUid : null);
  const panelId = useId();

  return (
    <section className="bv-card">
      <h2 className="bv-card__title">
        <button
          type="button"
          className="bv-collapse__toggle"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen(!open)}
        >
          Ver quién lo cargó
          <Icon name="chevron-right" />
        </button>
      </h2>
      <div className="bv-collapse__panel bv-stack bv-stack--form" id={panelId} hidden={!open}>
        {error ? (
          <ReadError error={error} retrying={retrying} onRetry={retry} titleRef={titleRef} />
        ) : access === undefined ? (
          <Loading />
        ) : access?.version !== version ? (
          // El código es más nuevo que la lectura del día.
          <p className="bv-page-hint">Mañana vas a ver acá quién cargó este código.</p>
        ) : (
          <>
            <LastUpdate readAt={readAt} />
            <MemberList title="Con el código" members={access.members.filter((m) => m.enabled)} />
            <MemberList title="Sin el código" members={access.members.filter((m) => !m.enabled)} />
          </>
        )}
      </div>
    </section>
  );
}

function MemberList({ title, members }: { title: string; members: AccessMembers['members'] }) {
  const titleId = useId();
  if (members.length === 0) return null;
  return (
    <div>
      <h3 className="bv-access__list-title" id={titleId}>
        {title}
      </h3>
      <ul className="bv-list bv-access__list" aria-labelledby={titleId}>
        {members.map(({ uid, alias }) => (
          <li key={uid}>{alias}</li>
        ))}
      </ul>
    </div>
  );
}

type PublishProps = { onClose: () => void; onPublished: () => void };

/** ACC-A11: avisa qué pasa con los atletas antes de vencer el código anterior. */
function PublishDialog({
  open,
  title,
  onClose,
  onPublished,
}: PublishProps & { open: boolean; title: string }) {
  const action = useAction<'publish'>();
  const textId = useId();
  const busy = action.busy === 'publish';
  return (
    <Modal open={open} title={title} onClose={onClose} dismissible={!busy} descriptionId={textId}>
      <PublishForm
        textId={textId}
        action={action}
        busy={busy}
        onClose={onClose}
        onPublished={onPublished}
      />
    </Modal>
  );
}

function PublishForm({
  textId,
  action,
  busy,
  onClose,
  onPublished,
}: PublishProps & {
  textId: string;
  action: ReturnType<typeof useAction<'publish'>>;
  busy: boolean;
}) {
  const { access: repo } = useRepositories();
  const { error, fields, run } = action;
  const formRef = useFocusFirstInvalid(fields);
  // Se monta al abrir el diálogo: cada vez propone otro.
  const [code, setCode] = useState(generateAccessCode);
  const [message, setMessage] = useState('');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run('publish', async () => {
      await repo.publish({ code, message });
      onPublished();
    });
  }

  return (
    <form ref={formRef} className="bv-stack bv-stack--form" noValidate onSubmit={handleSubmit}>
      <p className="bv-modal__text" id={textId}>
        Todos los atletas van a tener que cargarlo para seguir usando la app. En Estadísticas vas a
        ver a cada uno cuando lo cargue.
      </p>
      {error && <Alert announce>{error.message}</Alert>}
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
            required
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
        )}
      </Field>
      <Field
        label="Comentario (opcional)"
        hint="Lo ven los atletas en la pantalla del código."
        error={fields.message}
      >
        {(control) => (
          <textarea
            {...control}
            className={`${control.className} bv-field__textarea`}
            name="access-message"
            maxLength={LIMITS.accessMessage.max}
            rows={3}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
          />
        )}
      </Field>
      <div className="bv-modal__actions">
        <Button
          full
          data-autofocus
          aria-disabled={busy ? true : undefined}
          onClick={busy ? undefined : onClose}
        >
          Cancelar
        </Button>
        <Button type="submit" variant="primary" full loading={busy}>
          Publicar
        </Button>
      </div>
    </form>
  );
}
