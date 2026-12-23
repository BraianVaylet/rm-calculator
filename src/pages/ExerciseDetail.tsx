import {
  type ComponentProps,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { Link, useParams } from 'react-router';
import { useSession } from '../app/session';
import type { ExerciseDetail } from '../data/ports';
import { useRepositories } from '../data/RepositoriesContext';
import {
  bestEntry,
  changeFromPrevious,
  type EntryFormValues,
  entryToFormValues,
  entryValue,
} from '../domain/entries';
import { formatDate, formatNumber, todayLocal } from '../domain/format';
import type { RmEntry } from '../domain/models';
import { useAction } from '../hooks/useAction';
import { type EntryEditor, entryText, useEntryEditor } from '../hooks/useEntryEditor';
import { useExercise } from '../hooks/useExercise';
import { useRemoveExercise } from '../hooks/useRemoveExercise';
import { Alert } from '../ui/Alert';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Calculator } from '../ui/Calculator';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { EntryForm, emptyEntryValues } from '../ui/EntryForm';
import { ExerciseNotFound } from '../ui/ExerciseNotFound';
import { HistoryRow } from '../ui/HistoryRow';
import { IconButton } from '../ui/IconButton';
import { Icon } from '../ui/Icons';
import { OrphanNotice } from '../ui/OrphanNotice';
import { PageHeader } from '../ui/PageHeader';
import { ProgressChart } from '../ui/ProgressChart';
import { RemoveExerciseDialog } from '../ui/RemoveExerciseDialog';
import { RmEstimate } from '../ui/RmEstimate';
import { SavedNotice, savedMessage } from '../ui/SavedNotice';
import { Screen } from '../ui/Screen';
import { SeriesSection } from '../ui/SeriesSection';
import { Skeleton } from '../ui/Skeleton';

/** `/exercises/:id` — detalle, calculadora e historial (EJE-A18..A20, REG-A9, A10, spec 005). */
export function ExerciseDetailPage() {
  const { user } = useSession();
  const { id } = useParams();
  // `key`: otro ejercicio arranca con su base, formulario y diálogos de cero.
  return user && id ? (
    <DetailScreen key={id} uid={user.uid} id={id} isAdmin={user.isAdmin} />
  ) : null;
}

function DetailScreen({ uid, id, isAdmin }: { uid: string; id: string; isAdmin: boolean }) {
  const { detail, error } = useExercise(uid, id);
  // CAT-A5: el profe edita y borra los del catálogo; un huérfano suyo es como el de cualquiera.
  const catalogItem = detail?.source === 'catalog' && isAdmin && !detail.orphaned;
  const removal = useRemoveExercise(uid, id, catalogItem);
  const banner = error ?? removal.error;
  const missing = detail === null && !removal.leaving;
  // Editar y eliminar: uno propio, o uno del catálogo para el profe.
  const manage = detail?.source === 'own' || catalogItem;

  return (
    <Screen
      header={
        <PageHeader
          title={detail?.name ?? (missing ? 'Ejercicio' : null)}
          back={{ to: '/', label: 'Volver a Ejercicios' }}
          actions={manage && <ManageActions id={id} onAskRemove={removal.ask} />}
        />
      }
    >
      {detail ? (
        <DetailContent
          uid={uid}
          detail={detail}
          banner={banner?.message ?? null}
          onAskRemove={removal.ask}
        />
      ) : (
        <>
          {banner && <Alert announce>{banner.message}</Alert>}
          {detail === undefined && !banner && <LoadingDetail />}
          {missing && <ExerciseNotFound />}
        </>
      )}
      {detail && (
        <RemoveExerciseDialog
          name={detail.name}
          dialog={removal.dialog}
          kind={detail.orphaned ? 'orphan' : catalogItem ? 'catalog' : 'own'}
        />
      )}
    </Screen>
  );
}

function ManageActions({ id, onAskRemove }: { id: string; onAskRemove: () => void }) {
  return (
    <>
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
    </>
  );
}

/** La card de base y los porcentajes: lo primero que se ve (003 tech §6). */
function LoadingDetail() {
  return (
    <div className="bv-stack" aria-busy="true">
      <Skeleton height={112} radius="lg" />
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
  const { exercises } = useRepositories();
  const { id, gimnastico, observacion, dolor, entries, source, orphaned } = detail;
  const own = source === 'own';
  // USO-A14: el encabezado lleva solo el nombre; los badges van con la marca.
  const badges = (
    <>
      {gimnastico && <Badge tone="accent">Gimnástico</Badge>}
      {!own && <Badge>Recomendado</Badge>}
    </>
  );
  // Formulario de registro abierto y con qué valores (vacío, o el estimado de EST-A5). Sin
  // marcas arranca abierto (USO-A12). Es estado inicial y no se deriva de `entries`: borrar la
  // única marca no lo reabre y una sincronización no borra lo que se está escribiendo.
  const [registering, setRegistering] = useState<{ key: number; initial: EntryFormValues } | null>(
    () => (entries.length === 0 ? { key: 0, initial: emptyEntryValues(todayLocal()) } : null),
  );
  // Último registro guardado acá: el aviso «Guardado» habla de este (USO-A7).
  const [savedId, setSavedId] = useState<string | null>(null);
  const clearSaved = useCallback(() => setSavedId(null), []);
  const registerButton = useRef<HTMLButtonElement>(null);
  const formTop = useRef<HTMLDivElement>(null);
  const reopened = useRef(false);
  const historyId = useId();
  const keep = useAction<'keep'>();
  // CAT-A9, A10: en uno del catálogo las marcas se editan y borran acá, porque
  // no tiene pantalla de edición (CAT-A11); el único registro sí se borra.
  const editor = useEntryEditor({
    uid,
    id,
    gimnastico,
    entries,
    protectLast: own,
    fallbackFocus: registerButton,
  });
  // La vigente (REG-A6) es la base de la calculadora (CAL-A8) y la dueña de las series que se
  // cargan (SER-A7). El historial no la cambia (SER-A9).
  const current = entries[0];
  const savedText = savedId === null ? null : savedMessage(entries, savedId, gimnastico);

  // Al cerrar el formulario, el foco vuelve al botón que lo abrió.
  useEffect(() => {
    if (!registering && reopened.current) registerButton.current?.focus();
  }, [registering]);

  // El botón está fijo: el formulario puede abrirse lejos de lo que se está mirando. Corre
  // después del foco del formulario (hijo), que solo garantiza que se vea el campo. El que se
  // abrió solo al entrar (`key` 0) no se lleva la pantalla: taparía el nombre del ejercicio.
  useEffect(() => {
    if (registering && registering.key > 0) formTop.current?.scrollIntoView?.({ block: 'start' });
  }, [registering]);

  function closeForm(entryId?: string) {
    if (entryId) setSavedId(entryId);
    reopened.current = true;
    setRegistering(null);
  }

  function openForm(initial: EntryFormValues) {
    setSavedId(null);
    // `key` nueva: con el formulario ya abierto, «Guardar como RM» lo vuelve a armar.
    setRegistering((prev) => ({ key: (prev?.key ?? 0) + 1, initial }));
  }

  const empty = entries.length === 0;
  const anySeries = !gimnastico && entries.some((entry) => entry.series.length > 0);
  const registerLabel = empty
    ? gimnastico
      ? 'Registrar marca'
      : 'Registrar RM'
    : gimnastico
      ? 'Registrar nueva marca'
      : 'Registrar nuevo RM';
  const message = banner ?? keep.error?.message ?? editor.removeError?.message ?? null;

  /** EST-A5: abre el formulario precargado; no guarda nada solo. */
  function saveAsRm({ rmKg, date, comment }: { rmKg: number; date: string; comment: string }) {
    openForm(entryToFormValues({ rmKg, reps: null, date, comment }));
  }

  function keepOrphan() {
    // Sin esperar al servidor (spec 006): el snapshot local ya lo muestra como propio.
    void keep.run('keep', () => exercises(uid).keepOrphan(id));
  }

  return (
    <>
      {orphaned && (
        <OrphanNotice keeping={keep.busy === 'keep'} onKeep={keepOrphan} onRemove={onAskRemove} />
      )}

      {message && <Alert announce>{message}</Alert>}

      {empty ? (
        <div className="bv-detail-empty">
          <p className="bv-detail-empty__text">
            {gimnastico
              ? 'Todavía no registraste tu marca en este ejercicio.'
              : 'Todavía no registraste tu RM en este ejercicio.'}
          </p>
          {(gimnastico || !own) && <div className="bv-badges">{badges}</div>}
        </div>
      ) : (
        <BaseCard
          base={current}
          gimnastico={gimnastico}
          best={bestEntry(entries, gimnastico)}
          badges={badges}
        />
      )}

      {dolor && <Alert icon="zap">Genera dolor</Alert>}

      {/* CAL-A1; sin RM (registro gimnástico en un ejercicio común) no hay qué calcular. */}
      {!gimnastico && current?.rmKg != null && <Calculator rmKg={current.rmKg} />}

      {/* SER-A1, A2: con RM vigente y en modo común; sin RM la sección no existe. */}
      {!gimnastico && current?.rmKg != null && (
        <SeriesSection
          rmKg={current.rmKg}
          series={current.series}
          add={async (input) => (await exercises(uid).addSerie(id, current.id, input)).value}
          remove={(serie) => exercises(uid).removeSerie(id, current.id, serie)}
          onSaveAsRm={saveAsRm}
        />
      )}

      {/* USO-A4: debajo de la calculadora, para no empujar los porcentajes. */}
      {observacion && <Observation text={observacion} />}

      {/* El registro va antes de la estimación (EST-A1). */}
      {registering && (
        <div ref={formTop} className="bv-register-form">
          <EntryForm
            key={registering.key}
            title={registerLabel}
            gimnastico={gimnastico}
            initial={registering.initial}
            save={async (input) => {
              // Resuelve con el id local sin esperar al servidor (spec 006).
              const { value: entryId } = await exercises(uid).addEntry(id, input);
              closeForm(entryId);
            }}
            onCancel={() => closeForm()}
          />
        </div>
      )}
      {/* USO-A6, A7: la barra va siempre, por la región del aviso; sin botón no pinta nada. */}
      <div className="bv-cta-bar bv-cta-bar--fixed" data-idle={registering ? '' : undefined}>
        <SavedNotice text={savedText} onExpire={clearSaved} />
        {!registering && (
          <Button
            ref={registerButton}
            variant="soft"
            size="lg"
            full
            onClick={() => openForm(emptyEntryValues(todayLocal()))}
          >
            {registerLabel}
          </Button>
        )}
      </div>

      {/* EST-A1; «RM vigente» es el registro más nuevo (EST-A4). */}
      {!gimnastico && <RmEstimate hasRm={current?.rmKg != null} onSaveAsRm={saveAsRm} />}

      {!empty && (
        <section className="bv-stack bv-stack--tight" aria-labelledby={historyId}>
          <div className="bv-section-head">
            <h2 className="title-md" id={historyId} ref={editor.headingRef} tabIndex={-1}>
              Historial
            </h2>
            {anySeries && <p className="caption">Tocá un RM para ver sus series</p>}
          </div>
          {/* GRA-A1, A2: solo con 2 marcas o más. */}
          <ProgressChart entries={entries} gimnastico={gimnastico} />
          <ul className="bv-stack bv-stack--tight bv-list" aria-labelledby={historyId}>
            {entries.map((entry, index) => {
              const row = {
                entry,
                gimnastico,
                current: index === 0,
                change: changeFromPrevious(entries, entry.id, gimnastico),
              };
              return (
                <li key={entry.id}>
                  {own ? <HistoryRow {...row} /> : <EditableRow editor={editor} {...row} />}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {!own && <ConfirmDialog {...editor.dialog} />}
    </>
  );
}

type EditableRowProps = Omit<ComponentProps<typeof HistoryRow>, 'actions'> & {
  editor: EntryEditor;
};

/** Fila del historial de uno del catálogo: además se edita y se borra (CAT-A9). */
function EditableRow({ editor, ...row }: EditableRowProps) {
  const { entry, gimnastico } = row;
  const date = formatDate(entry.date);
  if (editor.editing === entry.id) {
    return (
      <EntryForm
        title={`Editar registro del ${date}`}
        titleLevel={3}
        gimnastico={gimnastico}
        initial={entryToFormValues(entry)}
        save={(input) => editor.update(entry, input)}
        onCancel={() => editor.close(editor.editId(entry.id))}
      />
    );
  }
  return (
    <HistoryRow
      {...row}
      actions={
        <>
          <IconButton
            id={editor.editId(entry.id)}
            label={`Editar registro del ${date}`}
            onClick={() => editor.open(entry.id)}
          >
            <Icon name="pencil" />
          </IconButton>
          <IconButton
            label={`Borrar registro del ${date}`}
            tone="danger"
            onClick={() => editor.askDelete(entry)}
          >
            <Icon name="trash" />
          </IconButton>
        </>
      }
    />
  );
}

/** Observación del ejercicio (EJE-A19): arranca oculta y el encabezado la muestra. */
function Observation({ text }: { text: string }) {
  const panelId = useId();
  // No se recuerda entre visitas, como la estimación (EST-A4).
  const [open, setOpen] = useState(false);
  return (
    <div className="bv-note bv-note--toggle">
      <button
        type="button"
        className="bv-note__toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((prev) => !prev)}
      >
        <Icon name="message-square" />
        <span>Observación</span>
        <Icon name="chevron-right" className="bv-note__chevron" />
      </button>
      <p id={panelId} hidden={!open}>
        {text}
      </p>
    </div>
  );
}

type BaseCardProps = {
  base: RmEntry | undefined;
  gimnastico: boolean;
  best: RmEntry | null;
  /** «Gimnástico» y «Recomendado». */
  badges: ReactNode;
};

/** Card de base (CAL-A2): qué valor alimenta la calculadora y de cuándo es. */
function BaseCard({ base, gimnastico, best, badges }: BaseCardProps) {
  const labelId = useId();
  // EJE-A16: el modo decide qué valor se lee; el registro no se reescribe.
  const value = base ? entryValue(base, gimnastico) : null;
  const top = best && entryValue(best, gimnastico);
  // USO-A8: la vigente manda (REG-A6), pero si bajó se dice cuál fue la mejor.
  const showBest = value !== null && top !== null && top > value;
  return (
    <section className="bv-card" aria-labelledby={labelId}>
      <div className="bv-base__head">
        <h2 className="bv-base__label" id={labelId}>
          {gimnastico ? 'Máximo de reps' : 'RM base'}
        </h2>
        <Badge tone="accent">Vigente</Badge>
        {badges}
      </div>
      <p className="bv-base__value">
        <span className="display-lg bv-num">{value == null ? '—' : formatNumber(value)}</span>
        <span className="bv-base__unit">{gimnastico ? 'reps' : 'kg'}</span>
        {base && <span className="bv-base__date bv-num">{formatDate(base.date)}</span>}
      </p>
      {showBest && best && (
        <p className="bv-base__best">
          Mejor marca: <span className="bv-num">{entryText(best, gimnastico)}</span> ·{' '}
          <span className="bv-num">{formatDate(best.date)}</span>
        </p>
      )}
      {base?.comment && <p className="bv-base__comment">{base.comment}</p>}
    </section>
  );
}
