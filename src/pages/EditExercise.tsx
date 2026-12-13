import { type FormEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { useSession } from '../app/session';
import type { ExerciseDetail } from '../data/ports';
import { useRepositories } from '../data/RepositoriesContext';
import { canRemoveEntry, entryToFormValues } from '../domain/entries';
import { AppError } from '../domain/errors';
import { formatDate, formatNumber, todayLocal } from '../domain/format';
import { LIMITS } from '../domain/limits';
import type { RmEntry } from '../domain/models';
import { useAction } from '../hooks/useAction';
import { useExercise } from '../hooks/useExercise';
import { useFocusFirstInvalid } from '../hooks/useFocusFirstInvalid';
import { useRemoveExercise } from '../hooks/useRemoveExercise';
import { useSavedFlash } from '../hooks/useSavedFlash';
import { Alert } from '../ui/Alert';
import { BackLink } from '../ui/BackLink';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { EntryForm, emptyEntryValues } from '../ui/EntryForm';
import { ExerciseNotFound } from '../ui/ExerciseNotFound';
import { Check, Field } from '../ui/Field';
import { IconButton } from '../ui/IconButton';
import { Icon } from '../ui/Icons';
import { RemoveExerciseDialog } from '../ui/RemoveExerciseDialog';
import { Skeleton } from '../ui/Skeleton';

/** `/exercises/:id/edit` — nombre, metadatos, historial y zona de peligro (EJE-A12..A18, REG-A11..A15). */
export function EditExercisePage() {
  const { user } = useSession();
  const { id } = useParams();
  // `key`: otro ejercicio monta sus formularios de cero (EJE-A15).
  return user && id ? <EditScreen key={id} uid={user.uid} id={id} /> : null;
}

function EditScreen({ uid, id }: { uid: string; id: string }) {
  const { detail, error } = useExercise(uid, id);
  const removal = useRemoveExercise(uid, id);
  const banner = error ?? removal.error;

  return (
    <div className="bv-stack">
      <BackLink to={`/exercises/${encodeURIComponent(id)}`}>Volver al ejercicio</BackLink>
      {detail && <h1 className="title-xl">Editar ejercicio</h1>}
      {banner && <Alert announce>{banner.message}</Alert>}
      {detail === undefined && !banner && <LoadingEdit />}
      {detail === null && !removal.leaving && <ExerciseNotFound />}
      {detail && (
        // EJE-A15: se monta con el primer snapshot y cada formulario toma sus
        // valores al montarse; los snapshots siguientes no los pisan.
        <EditContent uid={uid} detail={detail} onAskRemove={removal.ask} />
      )}
      {detail && <RemoveExerciseDialog name={detail.name} dialog={removal.dialog} />}
    </div>
  );
}

function LoadingEdit() {
  return (
    <div className="bv-stack" aria-busy="true">
      <Skeleton height={30} width="60%" />
      <Skeleton height={150} radius="lg" />
      <Skeleton height={300} radius="lg" />
    </div>
  );
}

type EditContentProps = { uid: string; detail: ExerciseDetail; onAskRemove: () => void };

function EditContent({ uid, detail, onAskRemove }: EditContentProps) {
  const dangerId = useId();
  return (
    <>
      <NameCard uid={uid} id={detail.id} initial={detail.name} />
      <MetaCard uid={uid} detail={detail} />
      <History uid={uid} id={detail.id} gimnastico={detail.gimnastico} entries={detail.entries} />
      <section className="bv-card bv-card--danger" aria-labelledby={dangerId}>
        <h2 className="bv-card__title" id={dangerId}>
          Eliminar ejercicio
        </h2>
        <p className="bv-card__text">
          Se borra «{detail.name}» con todo su historial. No se puede deshacer.
        </p>
        <Button variant="danger" full onClick={onAskRemove}>
          Eliminar ejercicio
        </Button>
      </section>
    </>
  );
}

/** Botón de guardar de una card: «✓ Guardado» 2 s después de guardar (EJE-A13, A14). */
function SaveButton({
  busy,
  saved,
  children,
}: {
  busy: boolean;
  saved: boolean;
  children: ReactNode;
}) {
  return (
    <Button type="submit" full loading={busy}>
      {/* El cambio de texto se anuncia: el foco suele seguir en el botón. */}
      <span className="bv-save-label" aria-live="polite">
        {saved ? (
          <>
            <Icon name="check" />
            Guardado
          </>
        ) : (
          children
        )}
      </span>
    </Button>
  );
}

function NameCard({ uid, id, initial }: { uid: string; id: string; initial: string }) {
  const { exercises } = useRepositories();
  const action = useAction<'save'>();
  const formRef = useFocusFirstInvalid(action.fields);
  const [saved, flash] = useSavedFlash();
  const [name, setName] = useState(initial);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void action.run('save', async () => {
      await exercises(uid).rename(id, name);
      flash();
    });
  }

  return (
    <Card>
      {action.error && <Alert announce>{action.error.message}</Alert>}
      <form ref={formRef} className="bv-stack bv-stack--form" noValidate onSubmit={handleSubmit}>
        <Field label="Nombre" error={action.fields.name}>
          {(control) => (
            <input
              {...control}
              name="name"
              autoComplete="off"
              autoCapitalize="words"
              enterKeyHint="done"
              required
              maxLength={LIMITS.exerciseName.max}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          )}
        </Field>
        <SaveButton busy={action.busy === 'save'} saved={saved}>
          Guardar nombre
        </SaveButton>
      </form>
    </Card>
  );
}

function MetaCard({ uid, detail }: { uid: string; detail: ExerciseDetail }) {
  const { exercises } = useRepositories();
  const action = useAction<'save'>();
  const formRef = useFocusFirstInvalid(action.fields);
  const [saved, flash] = useSavedFlash();
  const [meta, setMeta] = useState(() => ({
    gimnastico: detail.gimnastico,
    observacion: detail.observacion ?? '',
    dolor: detail.dolor,
  }));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void action.run('save', async () => {
      // EJE-A16: el modo solo cambia la vista; los registros quedan como están.
      // La observación en blanco vuelve como `null` del repositorio (tech §4).
      await exercises(uid).updateMeta(detail.id, meta);
      flash();
    });
  }

  return (
    <Card title="Observación y dolor">
      {action.error && <Alert announce>{action.error.message}</Alert>}
      <form ref={formRef} className="bv-stack bv-stack--form" noValidate onSubmit={handleSubmit}>
        <Check
          boxed
          title="Ejercicio gimnástico"
          hint="Sin cálculo de cargas. Registra el máximo de repeticiones (opcional)."
          checked={meta.gimnastico}
          onChange={(event) => setMeta((prev) => ({ ...prev, gimnastico: event.target.checked }))}
        />
        <Field label="Observación" error={action.fields.observacion}>
          {(control) => (
            <textarea
              {...control}
              className={`${control.className} bv-field__textarea`}
              name="observacion"
              maxLength={LIMITS.observacion.max}
              rows={3}
              placeholder="Ej: Mantener escápulas activas, cuidar la rodilla derecha…"
              value={meta.observacion}
              onChange={(event) =>
                setMeta((prev) => ({ ...prev, observacion: event.target.value }))
              }
            />
          )}
        </Field>
        <Check
          tone="danger"
          title="Genera dolor"
          hint="(lesión o molestia)"
          checked={meta.dolor}
          onChange={(event) => setMeta((prev) => ({ ...prev, dolor: event.target.checked }))}
        />
        <SaveButton busy={action.busy === 'save'} saved={saved}>
          Guardar observación
        </SaveButton>
      </form>
    </Card>
  );
}

/** «72,5 kg», «12 reps» o «— reps», según el modo actual (EJE-A16). */
function entryValue(entry: RmEntry, gimnastico: boolean): string {
  const value = gimnastico ? entry.reps : entry.rmKg;
  // Espacio duro: la cifra y la unidad no se separan al cortar la línea.
  return `${value == null ? '—' : formatNumber(value)}\u00a0${gimnastico ? 'reps' : 'kg'}`;
}

type HistoryProps = { uid: string; id: string; gimnastico: boolean; entries: RmEntry[] };

/** Historial editable (REG-A11..A15). Un solo formulario abierto a la vez. */
function History({ uid, id, gimnastico, entries }: HistoryProps) {
  const { exercises } = useRepositories();
  const prefix = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [editing, setEditing] = useState<string | null>(null);
  // El registro queda guardado al cerrar: el texto no se vacía durante el cierre.
  const [toDelete, setToDelete] = useState<RmEntry | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [lastWarning, setLastWarning] = useState(false);
  const remove = useAction<'remove'>();
  // Dónde dejar el foco cuando se cierra un formulario o el diálogo.
  const focusNext = useRef<string | null>(null);
  const onlyOne = !canRemoveEntry(entries.length);
  const addId = `${prefix}-add`;
  const editId = (entryId: string) => `${prefix}-edit-${entryId}`;
  const title = gimnastico ? 'Historial de marcas' : 'Historial de RMs';
  const addLabel = gimnastico ? 'Agregar marca' : 'Agregar RM';

  // Corre después del efecto del diálogo (hijo), así el foco no lo pisa el cierre.
  useEffect(() => {
    if (editing !== null || confirming || !focusNext.current) return;
    const target = focusNext.current;
    focusNext.current = null;
    if (target === 'heading') headingRef.current?.focus();
    else document.getElementById(target)?.focus();
  }, [editing, confirming]);

  function close(returnTo: string) {
    focusNext.current = returnTo;
    setEditing(null);
  }

  function open(target: string) {
    setLastWarning(false);
    setEditing(target);
  }

  function askDelete(entry: RmEntry) {
    // REG-A14: con un solo registro, el tacho avisa y no hace nada más.
    if (onlyOne) {
      setLastWarning(true);
      return;
    }
    setToDelete(entry);
    setConfirming(true);
  }

  function confirmDelete() {
    const entry = toDelete;
    if (!entry) return;
    void remove.run('remove', async () => {
      try {
        await exercises(uid).removeEntry(id, entry.id);
      } finally {
        focusNext.current = 'heading';
        setConfirming(false);
      }
    });
  }

  return (
    <section className="bv-stack bv-stack--tight" aria-labelledby={`${prefix}-title`}>
      <div className="bv-section-head">
        <h2 className="title-md" id={`${prefix}-title`} ref={headingRef} tabIndex={-1}>
          {title}
        </h2>
        {onlyOne && <p className="caption">El único registro no se puede borrar</p>}
      </div>
      {lastWarning && <Alert announce>{new AppError('LAST_ENTRY').message}</Alert>}
      {remove.error && <Alert announce>{remove.error.message}</Alert>}

      <ul className="bv-stack bv-stack--tight bv-list" aria-labelledby={`${prefix}-title`}>
        {entries.map((entry) => {
          const date = formatDate(entry.date);
          return (
            <li key={entry.id}>
              {editing === entry.id ? (
                <EntryForm
                  title={`Editar registro del ${date}`}
                  titleLevel={3}
                  gimnastico={gimnastico}
                  initial={entryToFormValues(entry)}
                  save={async (input) => {
                    await exercises(uid).updateEntry(id, entry.id, input);
                    close(editId(entry.id));
                  }}
                  onCancel={() => close(editId(entry.id))}
                />
              ) : (
                <div className="bv-card bv-entry">
                  <div className="bv-entry__main">
                    <span className="bv-entry__date bv-num">{date}</span>
                    <span className="bv-entry__value bv-num">{entryValue(entry, gimnastico)}</span>
                    {entry.comment && <span className="bv-entry__comment">{entry.comment}</span>}
                  </div>
                  <div className="bv-entry__actions">
                    <IconButton
                      id={editId(entry.id)}
                      label={`Editar registro del ${date}`}
                      onClick={() => open(entry.id)}
                    >
                      <Icon name="pencil" />
                    </IconButton>
                    <IconButton
                      label={`Borrar registro del ${date}`}
                      tone="danger"
                      aria-disabled={onlyOne || undefined}
                      onClick={() => askDelete(entry)}
                    >
                      <Icon name="trash" />
                    </IconButton>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {editing === 'new' ? (
        <EntryForm
          title={addLabel}
          titleLevel={3}
          gimnastico={gimnastico}
          initial={emptyEntryValues(todayLocal())}
          save={async (input) => {
            await exercises(uid).addEntry(id, input);
            close(addId);
          }}
          onCancel={() => close(addId)}
        />
      ) : (
        <Button id={addId} full onClick={() => open('new')}>
          {addLabel}
        </Button>
      )}

      <ConfirmDialog
        open={confirming}
        title="¿Borrar este registro?"
        message={
          toDelete
            ? `Se borra el registro de ${entryValue(toDelete, gimnastico)} del ${formatDate(toDelete.date)}.`
            : ''
        }
        confirmLabel="Borrar"
        loading={remove.busy === 'remove'}
        onConfirm={confirmDelete}
        onCancel={() => setConfirming(false)}
      />
    </section>
  );
}
