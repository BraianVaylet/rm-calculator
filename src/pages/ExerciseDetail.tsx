import {
  type ComponentProps,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { useSession } from '../app/session';
import type { ExerciseDetail } from '../data/ports';
import { useRepositories } from '../data/RepositoriesContext';
import {
  bestEntry,
  changeFromPrevious,
  type EntryFormValues,
  entryToFormValues,
  entryValue,
  newRecord,
} from '../domain/entries';
import { formatDate, formatNumber, todayLocal } from '../domain/format';
import type { RmEntry } from '../domain/models';
import type { RmWithSeries } from '../domain/series';
import type { SharedMark } from '../domain/share';
import { evolution, formatPercent } from '../domain/stats';
import { useAction } from '../hooks/useAction';
import { type EntryEditor, entryText, useEntryEditor } from '../hooks/useEntryEditor';
import { useExercise } from '../hooks/useExercise';
import { useRemoveExercise } from '../hooks/useRemoveExercise';
import { Alert } from '../ui/Alert';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Calculator } from '../ui/Calculator';
import { CollapseHeading } from '../ui/CollapseHeading';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { EntryForm, emptyEntryValues } from '../ui/EntryForm';
import { ExerciseNotFound } from '../ui/ExerciseNotFound';
import { exerciseTour } from '../ui/exerciseTour';
import { HistoryRow } from '../ui/HistoryRow';
import { IconButton } from '../ui/IconButton';
import { Icon, type IconName } from '../ui/Icons';
import { OrphanNotice } from '../ui/OrphanNotice';
import { PageHeader } from '../ui/PageHeader';
import { ProgressChart } from '../ui/ProgressChart';
import { RemoveExerciseDialog } from '../ui/RemoveExerciseDialog';
import { RmEstimate } from '../ui/RmEstimate';
import { SavedNotice, savedMessage } from '../ui/SavedNotice';
import { Screen } from '../ui/Screen';
import { SeriesSection } from '../ui/SeriesSection';
import { ShareMarkDialog } from '../ui/ShareMarkDialog';
import { Skeleton } from '../ui/Skeleton';
import { Tour } from '../ui/Tour';

/** `/exercises/:id` — detalle, calculadora, notas, series e historial (EJE-A18..A20, REG-A9, A10, spec 005). */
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
  const [touring, setTouring] = useState(false);
  const tourToggle = useRef<HTMLButtonElement>(null);

  return (
    <Screen
      header={
        <PageHeader
          title={detail?.name ?? (missing ? 'Ejercicio' : null)}
          back={{ to: '/', label: 'Volver a Ejercicios' }}
          actions={
            detail && (
              <>
                {manage && <ManageActions id={id} onAskRemove={removal.ask} />}
                {/* COM-A13: último, así la cruz que lo reemplaza queda en la esquina. */}
                <IconButton
                  ref={tourToggle}
                  label="Cómo funciona esta página"
                  onClick={() => setTouring(true)}
                >
                  <Icon name="info" />
                </IconButton>
              </>
            )
          }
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
      {detail && touring && (
        <Tour
          steps={exerciseTour(detail.gimnastico)}
          toggleRef={tourToggle}
          onClose={() => setTouring(false)}
        />
      )}
    </Screen>
  );
}

function ManageActions({ id, onAskRemove }: { id: string; onAskRemove: () => void }) {
  return (
    <div className="bv-header__group" data-tour="manage">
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
  );
}

/** La card de base y el dial: lo primero que se ve (003 tech §6). */
function LoadingDetail() {
  return (
    <div className="bv-stack" aria-busy="true">
      <Skeleton height={95} radius="lg" />
      <Skeleton height={210} radius="lg" />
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
  const { id, name, gimnastico, observacion, dolor, entries, source, orphaned } = detail;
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
  const justCreated = useJustCreated();
  const [savedId, setSavedId] = useState<string | null>(() => {
    const first = justCreated && entries[0];
    // Uno recién creado solo avisa si hay una marca para compartir (COM-A5).
    return first && newRecord(entries, first.id, gimnastico) ? first.id : null;
  });
  const clearSaved = useCallback(() => setSavedId(null), []);
  const registerButton = useRef<HTMLButtonElement>(null);
  const formTop = useRef<HTMLDivElement>(null);
  const reopened = useRef(false);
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
  // COM-A5: si la marca guardada supera a todas, se ofrece compartirla.
  const record = savedId === null ? null : newRecord(entries, savedId, gimnastico);
  // La marca que se está compartiendo: fija, aunque llegue otra mientras el diálogo está abierto.
  const [sharing, setSharing] = useState<SharedMark | null>(null);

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

  function shareRecord(mark: NonNullable<typeof record>) {
    clearSaved();
    setSharing({ name, gimnastico, ...mark, fresh: true });
  }

  function dismissOffer() {
    clearSaved();
    // «Ahora no» se va con el foco adentro.
    registerButton.current?.focus();
  }

  // El aviso que abrió el diálogo ya no está: el navegador no tiene a quién devolverle el foco.
  const wasSharing = useRef(false);
  useEffect(() => {
    if (sharing) wasSharing.current = true;
    else if (wasSharing.current) {
      wasSharing.current = false;
      if (document.activeElement === document.body) registerButton.current?.focus();
    }
  }, [sharing]);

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
          evolutionPercent={totalEvolution(entries, gimnastico)}
          badges={badges}
          onShare={(value) => setSharing({ name, gimnastico, value, gain: null, fresh: false })}
        />
      )}

      {dolor && <Alert icon="zap">Genera dolor</Alert>}

      {/* CAL-A1; sin RM (registro gimnástico en un ejercicio común) no hay qué calcular. */}
      {!gimnastico && current?.rmKg != null && <Calculator rmKg={current.rmKg} />}

      {/* EJE-A19: lo que escribió el atleta y lo que escribió la profe, cada cosa aparte. */}
      <Notes
        tour="notes"
        title="Mis notas"
        icon="file-text"
        hint="Lo que querés recordar la próxima vez que entrenes."
        notes={[own ? observacion : null, current?.comment]}
      />
      <Notes
        tour="coach"
        title="Notas de la profe"
        icon="message-square"
        hint="Indicaciones de la profe para entrenar mejor este ejercicio."
        notes={[own ? null : observacion]}
      />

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

      {/* El registro va antes de la estimación (EST-A1). */}
      {registering && (
        <div ref={formTop} className="bv-register-form" data-tour="register">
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
        <SavedNotice
          text={savedText}
          onExpire={clearSaved}
          offer={
            record && {
              question: gimnastico ? '¿Compartís tu nueva marca?' : '¿Compartís tu nuevo RM?',
              onAccept: () => shareRecord(record),
              onDecline: dismissOffer,
            }
          }
        />
        {!registering && (
          <Button
            ref={registerButton}
            data-tour="register"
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
        <History entries={entries} gimnastico={gimnastico} editor={editor} editable={!own} />
      )}

      {!own && <ConfirmDialog {...editor.dialog} />}
      <ShareMarkDialog mark={sharing} onClose={() => setSharing(null)} />
    </>
  );
}

/**
 * ¿Se llega de crear el ejercicio (COM-A5)? Se lee una vez y se borra del historial del
 * navegador: al recargar o volver no es nuevo.
 */
function useJustCreated(): boolean {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [created] = useState(() => (state as { created?: boolean } | null)?.created === true);
  useEffect(() => {
    if (created) navigate('.', { replace: true, state: null });
  }, [created, navigate]);
  return created;
}

type HistoryProps = {
  entries: RmWithSeries[];
  gimnastico: boolean;
  editor: EntryEditor;
  /** En los del catálogo cada registro se edita y se borra acá (CAT-A9). */
  editable: boolean;
};

/** Historial plegable (REG-A9): el gráfico y los registros, del más nuevo al más viejo. */
function History({ entries, gimnastico, editor, editable }: HistoryProps) {
  const headingId = useId();
  const panelId = useId();
  // Siempre arranca cerrado; no se recuerda entre visitas, como «Mis Series» (SER-A1).
  const [open, setOpen] = useState(false);
  const anySeries = !gimnastico && entries.some((entry) => entry.series.length > 0);
  return (
    <section className="bv-card bv-history" aria-labelledby={headingId} data-tour="history">
      <CollapseHeading
        id={headingId}
        panelId={panelId}
        open={open}
        onToggle={() => setOpen((prev) => !prev)}
        icon="trending-up"
        hint="Seguí la evolución de tus marcas: cada suba y cada baja cuentan."
        headingRef={editor.headingRef}
      >
        Historial
      </CollapseHeading>
      {/* `hidden` y no desmontar: cerrar no borra una edición a medias. */}
      <div className="bv-stack bv-stack--tight bv-collapse__panel" id={panelId} hidden={!open}>
        {anySeries && <p className="caption bv-history__hint">Tocá un RM para ver sus series</p>}
        {/* GRA-A1, A2: solo con 2 marcas o más. */}
        <ProgressChart entries={entries} gimnastico={gimnastico} />
        <ul className="bv-list" aria-labelledby={headingId}>
          {entries.map((entry, index) => {
            const row = {
              entry,
              gimnastico,
              current: index === 0,
              change: changeFromPrevious(entries, entry.id, gimnastico),
            };
            return (
              <li key={entry.id} className="bv-history__row">
                {editable ? <EditableRow editor={editor} {...row} /> : <HistoryRow {...row} />}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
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

type NotesProps = {
  /** Parte que explica el tutorial (COM-A16). */
  tour: string;
  title: string;
  icon: IconName;
  hint: string;
  notes: (string | null | undefined)[];
};

/** Notas del ejercicio (EJE-A19): arrancan ocultas y el encabezado las muestra. */
function Notes({ tour, title, icon, hint, notes }: NotesProps) {
  const headingId = useId();
  const panelId = useId();
  // No se recuerda entre visitas, como la estimación (EST-A4).
  const [open, setOpen] = useState(false);
  const written = [...new Set(notes.filter(Boolean))];
  if (written.length === 0) return null;
  return (
    <section className="bv-card" aria-labelledby={headingId} data-tour={tour}>
      <CollapseHeading
        id={headingId}
        panelId={panelId}
        open={open}
        onToggle={() => setOpen((prev) => !prev)}
        icon={icon}
        hint={hint}
      >
        {title}
      </CollapseHeading>
      <div
        className="bv-stack bv-stack--tight bv-collapse__panel bv-notes"
        id={panelId}
        hidden={!open}
      >
        {written.map((text) => (
          <p key={text}>{text}</p>
        ))}
      </div>
    </section>
  );
}

/** CAL-A11: el % de «Todo» en Estadísticas (STA-A3); `null` con menos de dos marcas. */
function totalEvolution(entries: readonly RmEntry[], gimnastico: boolean): number | null {
  const result = evolution(entries, gimnastico, null);
  return result.status === 'ok' ? result.percent : null;
}

type BaseCardProps = {
  base: RmEntry | undefined;
  gimnastico: boolean;
  best: RmEntry | null;
  evolutionPercent: number | null;
  /** «Gimnástico» y «Recomendado». */
  badges: ReactNode;
  /** Compartir el valor que se muestra (COM-A4). */
  onShare: (value: number) => void;
};

/** Card de base (CAL-A2): qué valor alimenta la calculadora y de cuándo es. */
function BaseCard({ base, gimnastico, best, evolutionPercent, badges, onShare }: BaseCardProps) {
  const labelId = useId();
  // EJE-A16: el modo decide qué valor se lee; el registro no se reescribe.
  const value = base ? entryValue(base, gimnastico) : null;
  const top = best && entryValue(best, gimnastico);
  // USO-A8: la vigente manda (REG-A6), pero si bajó se dice cuál fue la mejor.
  const showBest = value !== null && top !== null && top > value;
  return (
    <section className="bv-card bv-base" aria-labelledby={labelId} data-tour="base">
      <div className="bv-base__head">
        <h2 className="bv-base__label" id={labelId}>
          {gimnastico ? 'Máximo de reps' : 'RM base'}
        </h2>
        <Badge tone="accent">Vigente</Badge>
        {badges}
        {value !== null && (
          <IconButton
            label={gimnastico ? 'Compartir tu marca' : 'Compartir tu RM'}
            className="bv-base__share"
            data-tour="share"
            onClick={() => onShare(value)}
          >
            <Icon name="share" />
          </IconButton>
        )}
      </div>
      <div className="bv-base__row">
        <p className="bv-base__value">
          <span className="display-lg bv-num">{value == null ? '—' : formatNumber(value)}</span>
          <span className="bv-base__unit">{gimnastico ? 'reps' : 'kg'}</span>
          {base && <span className="bv-base__date bv-num">{formatDate(base.date)}</span>}
        </p>
        {value !== null && evolutionPercent !== null && (
          <p className="bv-base__evolution">
            <span className="bv-base__evolution-label">Evolución</span>{' '}
            <span className="bv-base__evolution-value bv-num">
              {formatPercent(evolutionPercent)}
            </span>
          </p>
        )}
      </div>
      {showBest && best && (
        <p className="bv-base__best">
          Mejor marca: <span className="bv-num">{entryText(best, gimnastico)}</span> ·{' '}
          <span className="bv-num">{formatDate(best.date)}</span>
        </p>
      )}
    </section>
  );
}
