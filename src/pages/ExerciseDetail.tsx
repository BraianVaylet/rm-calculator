import { type FormEvent, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useSession } from '../app/session';
import type { ExerciseDetail } from '../data/ports';
import { useRepositories } from '../data/RepositoriesContext';
import { type EntryFormValues, entryFormToInput } from '../domain/entries';
import { formatDate, formatNumber, todayLocal } from '../domain/format';
import type { RmEntry } from '../domain/models';
import { useAction } from '../hooks/useAction';
import { useExercise } from '../hooks/useExercise';
import { useFocusFirstInvalid } from '../hooks/useFocusFirstInvalid';
import { Alert } from '../ui/Alert';
import { advanceOnEnter } from '../ui/advanceOnEnter';
import { BackLink } from '../ui/BackLink';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { ButtonLink } from '../ui/ButtonLink';
import { Calculator } from '../ui/Calculator';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { EmptyState } from '../ui/EmptyState';
import { EntryFields, entryErrorsFrom } from '../ui/EntryFields';
import { HistoryRow } from '../ui/HistoryRow';
import { IconButton } from '../ui/IconButton';
import { Icon } from '../ui/Icons';
import { Modal } from '../ui/Modal';
import { Skeleton } from '../ui/Skeleton';
import { techniqueImageUrl } from '../ui/techniqueImages';

/** `/exercises/:id` — detalle, calculadora e historial (EJE-A18..A21, REG-A9, A10, spec 005). */
export function ExerciseDetailPage() {
  const { user } = useSession();
  const { id } = useParams();
  // `key`: otro ejercicio arranca con su base, formulario y diálogos de cero.
  return user && id ? <DetailScreen key={id} uid={user.uid} id={id} /> : null;
}

function DetailScreen({ uid, id }: { uid: string; id: string }) {
  const { exercises } = useRepositories();
  const navigate = useNavigate();
  const { detail, error } = useExercise(uid, id);
  const remove = useAction<'remove'>();
  const [confirming, setConfirming] = useState(false);
  // Tras borrar, el snapshot `null` llega antes de navegar: no es «no encontrado».
  const [leaving, setLeaving] = useState(false);

  function handleRemove() {
    void remove.run('remove', async () => {
      setLeaving(true);
      try {
        // EJE-A18: vuelve a la Home sin esperar al servidor (spec 006).
        await exercises(uid).remove(id);
      } catch (thrown) {
        setLeaving(false);
        setConfirming(false);
        throw thrown;
      }
      navigate('/', { replace: true });
    });
  }

  const banner = error ?? remove.error;

  return (
    <div className="bv-stack">
      {detail ? (
        <DetailContent
          uid={uid}
          detail={detail}
          banner={banner?.message ?? null}
          onAskRemove={() => setConfirming(true)}
        />
      ) : (
        <>
          <BackLink to="/">Ejercicios</BackLink>
          {banner && <Alert announce>{banner.message}</Alert>}
          {detail === undefined && !banner && <LoadingDetail />}
          {detail === null && !leaving && (
            <EmptyState
              icon="barbell"
              title="No encontramos ese ejercicio"
              text="Puede que lo hayas eliminado."
              action={<ButtonLink to="/">Ir a mis ejercicios</ButtonLink>}
            />
          )}
        </>
      )}
      {detail && (
        <ConfirmDialog
          open={confirming}
          title={`¿Eliminar «${detail.name}»?`}
          message="Se borra el ejercicio con todo su historial. No se puede deshacer."
          confirmLabel="Eliminar"
          loading={remove.busy === 'remove'}
          onConfirm={handleRemove}
          onCancel={() => setConfirming(false)}
        />
      )}
    </div>
  );
}

/** Título y card de base: lo primero que se ve (003 tech §6). */
function LoadingDetail() {
  return (
    <div className="bv-stack" aria-busy="true">
      <Skeleton height={30} width="60%" />
      <Skeleton height={112} radius="lg" />
    </div>
  );
}

type DetailContentProps = {
  uid: string;
  detail: ExerciseDetail;
  banner: string | null;
  onAskRemove: () => void;
};

function DetailContent({ uid, detail, banner, onAskRemove }: DetailContentProps) {
  const { id, name, gimnastico, observacion, dolor, entries } = detail;
  const [baseId, setBaseId] = useState<string | null>(null);
  const [showTechnique, setShowTechnique] = useState(false);
  const [registering, setRegistering] = useState(false);
  const registerButton = useRef<HTMLButtonElement>(null);
  const reopened = useRef(false);
  const historyId = useId();
  // Una base borrada (o todavía sin elegir) vuelve sola a la vigente (CAL-A8).
  const base = entries.find((entry) => entry.id === baseId) ?? entries[0];
  const imageUrl = techniqueImageUrl(name);

  // Al cerrar el formulario, el foco vuelve al botón que lo abrió.
  useEffect(() => {
    if (!registering && reopened.current) registerButton.current?.focus();
  }, [registering]);

  function closeForm(savedId?: string) {
    if (savedId) setBaseId(savedId);
    reopened.current = true;
    setRegistering(false);
  }

  const registerLabel = gimnastico ? 'Registrar nueva marca' : 'Registrar nuevo RM';

  return (
    <>
      <div className="bv-detail-top">
        <BackLink to="/">Ejercicios</BackLink>
        <div className="bv-detail-top__actions">
          {imageUrl && (
            <IconButton label="Ver técnica del ejercicio" onClick={() => setShowTechnique(true)}>
              <Icon name="image" />
            </IconButton>
          )}
          <Link
            to={`/exercises/${encodeURIComponent(id)}/edit`}
            className="bv-icon-button"
            aria-label="Editar ejercicio"
          >
            <Icon name="pencil" />
          </Link>
          <IconButton label="Eliminar ejercicio" tone="danger" onClick={onAskRemove}>
            <Icon name="trash" />
          </IconButton>
        </div>
      </div>

      <div className="bv-detail-title">
        <h1 className="title-xl">{name}</h1>
        {gimnastico && <Badge tone="accent">Gimnástico</Badge>}
      </div>

      {banner && <Alert announce>{banner}</Alert>}

      <BaseCard base={base} gimnastico={gimnastico} current={base === entries[0]} />

      {observacion && (
        <div className="bv-note">
          <Icon name="message-square" />
          <p>{observacion}</p>
        </div>
      )}
      {dolor && <Alert icon="zap">Genera dolor</Alert>}

      {/* CAL-A1; sin RM (registro gimnástico en un ejercicio común) no hay qué calcular. */}
      {!gimnastico && base?.rmKg != null && <Calculator rmKg={base.rmKg} />}

      <section className="bv-stack bv-stack--tight" aria-labelledby={historyId}>
        <div className="bv-section-head">
          <h2 className="title-md" id={historyId}>
            Historial
          </h2>
          <p className="caption">Tocá uno para usarlo de base</p>
        </div>
        <ul className="bv-stack bv-stack--tight bv-list" aria-labelledby={historyId}>
          {entries.map((entry, index) => (
            <li key={entry.id}>
              <HistoryRow
                entry={entry}
                gimnastico={gimnastico}
                current={index === 0}
                selected={entry === base}
                onSelect={(picked) => setBaseId(picked.id)}
              />
            </li>
          ))}
        </ul>
      </section>

      {registering ? (
        <NewEntryForm
          uid={uid}
          exerciseId={id}
          gimnastico={gimnastico}
          title={registerLabel}
          onSaved={closeForm}
          onCancel={() => closeForm()}
        />
      ) : (
        <Button ref={registerButton} full onClick={() => setRegistering(true)}>
          {registerLabel}
        </Button>
      )}

      {imageUrl && (
        <Modal
          open={showTechnique}
          title={`Técnica · ${name}`}
          onClose={() => setShowTechnique(false)}
        >
          <img
            className="bv-technique"
            src={imageUrl}
            alt={`Demostración de ${name}`}
            // Las diez miden 900×491: el modal reserva el alto antes de que llegue.
            width={900}
            height={491}
            loading="lazy"
            decoding="async"
          />
        </Modal>
      )}
    </>
  );
}

type BaseCardProps = { base: RmEntry | undefined; gimnastico: boolean; current: boolean };

/** Card de base (CAL-A2): qué valor alimenta la calculadora y de cuándo es. */
function BaseCard({ base, gimnastico, current }: BaseCardProps) {
  const labelId = useId();
  // EJE-A16: el modo decide qué valor se lee; el registro no se reescribe.
  const value = gimnastico ? base?.reps : base?.rmKg;
  return (
    <section className="bv-card" aria-labelledby={labelId}>
      <div className="bv-base__head">
        <h2 className="bv-base__label" id={labelId}>
          {gimnastico ? 'Máximo de reps' : 'RM base'}
        </h2>
        {current ? <Badge tone="accent">Vigente</Badge> : <Badge>Histórico</Badge>}
      </div>
      <p className="bv-base__value">
        <span className="display-lg bv-num">{value == null ? '—' : formatNumber(value)}</span>
        <span className="bv-base__unit">{gimnastico ? 'reps' : 'kg'}</span>
        {base && <span className="bv-base__date bv-num">{formatDate(base.date)}</span>}
      </p>
      {base?.comment && <p className="bv-base__comment">{base.comment}</p>}
    </section>
  );
}

type NewEntryFormProps = {
  uid: string;
  exerciseId: string;
  gimnastico: boolean;
  title: string;
  onSaved: (entryId: string) => void;
  onCancel: () => void;
};

/**
 * Registrar una marca (REG-A10). Se monta al abrir y se desmonta al cerrar:
 * cada apertura arranca vacía, con la fecha de hoy.
 */
function NewEntryForm({
  uid,
  exerciseId,
  gimnastico,
  title,
  onSaved,
  onCancel,
}: NewEntryFormProps) {
  const { exercises } = useRepositories();
  const action = useAction<'save'>();
  const formRef = useFocusFirstInvalid(action.fields);
  const titleId = useId();
  const [values, setValues] = useState<EntryFormValues>(() => ({
    rm: '',
    reps: '',
    date: todayLocal(),
    comment: '',
  }));
  const errors = useMemo(() => entryErrorsFrom(action.fields), [action.fields]);

  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>('input')?.focus();
  }, [formRef]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Doble toque: `useAction` es single-flight y el botón en carga no envía.
    // Al terminar, `busy` vuelve a null en el mismo render que cierra el
    // formulario: no queda ventana para un segundo registro.
    void action.run('save', async () => {
      // Resuelve con el id local sin esperar al servidor (spec 006).
      const { value: entryId } = await exercises(uid).addEntry(
        exerciseId,
        entryFormToInput(gimnastico, values),
      );
      onSaved(entryId);
    });
  }

  return (
    <section className="bv-card" aria-labelledby={titleId}>
      <h2 className="bv-card__title" id={titleId}>
        {title}
      </h2>
      {action.error && <Alert announce>{action.error.message}</Alert>}
      <form
        ref={formRef}
        className="bv-stack bv-stack--form"
        noValidate
        onSubmit={handleSubmit}
        onKeyDown={advanceOnEnter}
      >
        <EntryFields
          gimnastico={gimnastico}
          values={values}
          errors={errors}
          lastHint="go"
          onChange={(patch) => setValues((prev) => ({ ...prev, ...patch }))}
        />
        <div className="bv-form-actions">
          <Button full onClick={onCancel}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" full loading={action.busy === 'save'}>
            Guardar
          </Button>
        </div>
      </form>
    </section>
  );
}
