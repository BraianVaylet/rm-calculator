import { type FormEvent, type ReactNode, useId, useState } from 'react';
import { Navigate, useParams } from 'react-router';
import { type SessionUser, useSession } from '../app/session';
import type { ExerciseDetail } from '../data/ports';
import { useRepositories } from '../data/RepositoriesContext';
import { entryToFormValues } from '../domain/entries';
import { AppError } from '../domain/errors';
import { formatDate, todayLocal } from '../domain/format';
import { LIMITS } from '../domain/limits';
import type { RmWithSeries } from '../domain/series';
import { useAction } from '../hooks/useAction';
import { entryText, useEntryEditor } from '../hooks/useEntryEditor';
import { useExercise } from '../hooks/useExercise';
import { useFocusFirstInvalid } from '../hooks/useFocusFirstInvalid';
import { useRemoveExercise } from '../hooks/useRemoveExercise';
import { useSavedFlash } from '../hooks/useSavedFlash';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { EntryForm, emptyEntryValues } from '../ui/EntryForm';
import { ExerciseNotFound } from '../ui/ExerciseNotFound';
import { Check, Field } from '../ui/Field';
import { IconButton } from '../ui/IconButton';
import { Icon } from '../ui/Icons';
import { PageHeader } from '../ui/PageHeader';
import { CATALOG_REMOVE_TEXT, RemoveExerciseDialog } from '../ui/RemoveExerciseDialog';
import { Screen } from '../ui/Screen';
import { Skeleton } from '../ui/Skeleton';

/** `/exercises/:id/edit` — nombre, metadatos, historial y zona de peligro (EJE-A12..A18, REG-A11..A15). */
export function EditExercisePage() {
  const { user } = useSession();
  const { id } = useParams();
  // `key`: otro ejercicio monta sus formularios de cero (EJE-A15).
  return user && id ? <EditScreen key={id} user={user} id={id} /> : null;
}

function EditScreen({ user, id }: { user: SessionUser; id: string }) {
  const { uid, isAdmin, roleKnown } = user;
  const { detail, error } = useExercise(uid, id);
  // CAT-A4: el profe edita los del catálogo; un huérfano suyo es como el de cualquiera.
  const catalogItem = detail?.source === 'catalog' && isAdmin && !detail.orphaned;
  const removal = useRemoveExercise(uid, id, catalogItem);
  const banner = error ?? removal.error;
  const detailPath = `/exercises/${encodeURIComponent(id)}`;

  // CAT-A11: el atleta no edita uno del catálogo; sus marcas se manejan desde el detalle.
  // Con el rol todavía en camino no se decide: el profe que entra por URL no rebota.
  const waitingRole = detail?.source === 'catalog' && !roleKnown;
  if (detail?.source === 'catalog' && !catalogItem && !waitingRole) {
    return <Navigate to={detailPath} replace />;
  }

  return (
    <Screen
      header={
        <PageHeader
          title="Editar ejercicio"
          back={{ to: detailPath, label: 'Volver al ejercicio' }}
        />
      }
    >
      {banner && <Alert announce>{banner.message}</Alert>}
      {(detail === undefined || waitingRole) && !banner && <LoadingEdit />}
      {detail === null && !removal.leaving && <ExerciseNotFound />}
      {detail && !waitingRole && (
        // EJE-A15: se monta con el primer snapshot y cada formulario toma sus
        // valores al montarse; los snapshots siguientes no los pisan.
        <EditContent
          uid={uid}
          detail={detail}
          catalogItem={catalogItem}
          onAskRemove={removal.ask}
        />
      )}
      {detail && (
        <RemoveExerciseDialog
          name={detail.name}
          dialog={removal.dialog}
          kind={catalogItem ? 'catalog' : 'own'}
        />
      )}
    </Screen>
  );
}

function LoadingEdit() {
  return (
    <div className="bv-stack" aria-busy="true">
      <Skeleton height={150} radius="lg" />
      <Skeleton height={300} radius="lg" />
    </div>
  );
}

type EditContentProps = {
  uid: string;
  detail: ExerciseDetail;
  /** Uno del catálogo editado por el profe (CAT-A4, A5). */
  catalogItem: boolean;
  onAskRemove: () => void;
};

function EditContent({ uid, detail, catalogItem, onAskRemove }: EditContentProps) {
  const { exercises, catalog } = useRepositories();
  const dangerId = useId();
  const { id } = detail;
  return (
    <>
      <NameCard
        initial={detail.name}
        save={(name) =>
          catalogItem ? catalog.update(id, { name }) : exercises(uid).rename(id, name)
        }
      />
      <MetaCard
        detail={detail}
        withDolor={!catalogItem}
        save={({ dolor, ...meta }) =>
          catalogItem ? catalog.update(id, meta) : exercises(uid).updateMeta(id, { ...meta, dolor })
        }
      />
      {/* Las marcas del profe en uno del catálogo se manejan desde el detalle (FE-12). */}
      {!catalogItem && (
        <History uid={uid} id={id} gimnastico={detail.gimnastico} entries={detail.entries} />
      )}
      <section className="bv-card bv-card--danger" aria-labelledby={dangerId}>
        <h2 className="bv-card__title" id={dangerId}>
          Eliminar ejercicio
        </h2>
        <p className="bv-card__text">
          {catalogItem
            ? CATALOG_REMOVE_TEXT
            : `Se borra «${detail.name}» con todo su historial. No se puede deshacer.`}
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

type NameCardProps = { initial: string; save: (name: string) => Promise<unknown> };

function NameCard({ initial, save }: NameCardProps) {
  const action = useAction<'save'>();
  const formRef = useFocusFirstInvalid(action.fields);
  const [saved, flash] = useSavedFlash();
  const [name, setName] = useState(initial);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void action.run('save', async () => {
      await save(name);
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

type Meta = { gimnastico: boolean; observacion: string; dolor: boolean };

type MetaCardProps = {
  detail: ExerciseDetail;
  /** «Genera dolor» es del atleta: el profe no la ve en el catálogo (CAT-A4). */
  withDolor: boolean;
  save: (meta: Meta) => Promise<unknown>;
};

function MetaCard({ detail, withDolor, save }: MetaCardProps) {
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
      await save(meta);
      flash();
    });
  }

  return (
    <Card title={withDolor ? 'Observación y dolor' : 'Observación'}>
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
        {withDolor && (
          <Check
            tone="danger"
            title="Genera dolor"
            hint="(lesión o molestia)"
            checked={meta.dolor}
            onChange={(event) => setMeta((prev) => ({ ...prev, dolor: event.target.checked }))}
          />
        )}
        <SaveButton busy={action.busy === 'save'} saved={saved}>
          Guardar observación
        </SaveButton>
      </form>
    </Card>
  );
}

type HistoryProps = { uid: string; id: string; gimnastico: boolean; entries: RmWithSeries[] };

/** Historial editable (REG-A11..A15). Un solo formulario abierto a la vez. */
function History({ uid, id, gimnastico, entries }: HistoryProps) {
  const { exercises } = useRepositories();
  const editor = useEntryEditor({ uid, id, gimnastico, entries, protectLast: true });
  const { prefix, editing, open, close, editId, onlyOne } = editor;
  const addId = `${prefix}-add`;
  const title = gimnastico ? 'Historial de marcas' : 'Historial de RMs';
  const addLabel = gimnastico ? 'Agregar marca' : 'Agregar RM';

  return (
    <section className="bv-stack bv-stack--tight" aria-labelledby={`${prefix}-title`}>
      <div className="bv-section-head">
        <h2 className="title-md" id={`${prefix}-title`} ref={editor.headingRef} tabIndex={-1}>
          {title}
        </h2>
        {onlyOne && <p className="caption">El único registro no se puede borrar</p>}
      </div>
      {editor.lastWarning && <Alert announce>{new AppError('LAST_ENTRY').message}</Alert>}
      {editor.removeError && <Alert announce>{editor.removeError.message}</Alert>}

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
                  save={(input) => editor.update(entry, input)}
                  onCancel={() => close(editId(entry.id))}
                />
              ) : (
                <div className="bv-card bv-entry">
                  <div className="bv-entry__main">
                    <span className="bv-entry__date bv-num">{date}</span>
                    <span className="bv-entry__value bv-num">{entryText(entry, gimnastico)}</span>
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
                      onClick={() => editor.askDelete(entry)}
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

      <ConfirmDialog {...editor.dialog} />
    </section>
  );
}
