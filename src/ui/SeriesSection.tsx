import { type FormEvent, useEffect, useId, useRef, useState } from 'react';
import { estimateComment } from '../domain/estimate';
import { formatDate, todayLocal } from '../domain/format';
import { LIMITS } from '../domain/limits';
import type { SerieInput } from '../domain/schemas';
import {
  canAddSerie,
  risenEstimate,
  risenText,
  type Serie,
  type SerieFormValues,
  serieFormToInput,
  serieText,
} from '../domain/series';
import { useAction } from '../hooks/useAction';
import { useFocusFirstInvalid } from '../hooks/useFocusFirstInvalid';
import { Alert } from './Alert';
import { advanceOnEnter } from './advanceOnEnter';
import { Button } from './Button';
import { CollapseHeading } from './CollapseHeading';
import { ConfirmDialog } from './ConfirmDialog';
import { Field } from './Field';
import { IconButton } from './IconButton';
import { Icon } from './Icons';
import { SeriesList } from './SeriesList';

type SeriesSectionProps = {
  /** El RM vigente, dueño de las series. */
  rmKg: number;
  series: Serie[];
  /** Devuelve el id de la serie. Un `VALIDATION` vuelve como errores por campo. */
  add: (input: SerieInput) => Promise<string>;
  remove: (serie: Serie) => Promise<unknown>;
  onSaveAsRm: (prefill: { rmKg: number; date: string; comment: string }) => void;
};

const EMPTY: SerieFormValues = { reps: '', kg: '' };

/** Sección «Mis Series» del detalle (spec 018): repeticiones con una carga, del RM vigente. */
export function SeriesSection({ rmKg, series, add, remove, onSaveAsRm }: SeriesSectionProps) {
  const headingId = useId();
  const panelId = useId();
  const risenId = useId();
  // SER-A1: siempre arranca cerrada; no se recuerda entre visitas.
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState(EMPTY);
  // Lo último que se hizo, para anunciarlo; volver a escribir lo da por leído.
  const [last, setLast] = useState<{ kind: 'added' | 'removed'; id: string } | null>(null);
  // Queda guardada al cerrar: el texto del diálogo no se vacía durante el cierre.
  const [toDelete, setToDelete] = useState<Serie | null>(null);
  const [confirming, setConfirming] = useState(false);
  const action = useAction<'add' | 'remove'>();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const focusToggle = useRef(false);
  const formRef = useFocusFirstInvalid(action.fields);
  const repsRef = useRef<HTMLInputElement>(null);
  const fullRef = useRef<HTMLParagraphElement>(null);
  // La lista llega por la suscripción: se anuncia recién cuando la serie está a la vista.
  const shownId =
    last?.kind === 'added' && series.some((serie) => serie.id === last.id) ? last.id : null;

  // SER-A11: el mejor RM estimado de las series, si supera al vigente.
  const risen = risenEstimate(rmKg, series);

  // SER-A4: el foco queda listo para la próxima; si era la última, en el aviso del tope.
  useEffect(() => {
    if (shownId !== null) (repsRef.current ?? fullRef.current)?.focus();
  }, [shownId]);

  // Corre después del efecto del diálogo (hijo), así el foco no lo pisa el cierre.
  useEffect(() => {
    if (confirming || !focusToggle.current) return;
    focusToggle.current = false;
    toggleRef.current?.focus();
  }, [confirming]);

  function change(patch: Partial<SerieFormValues>) {
    setLast(null);
    setValues((prev) => ({ ...prev, ...patch }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Segundo toque sobre los campos recién vaciados: no hay nada que corregir.
    if (last?.kind === 'added') {
      repsRef.current?.focus();
      return;
    }
    void action.run('add', async () => {
      // Resuelve con el id local sin esperar al servidor (spec 006).
      const id = await add(serieFormToInput(values, todayLocal()));
      setValues(EMPTY);
      setLast({ kind: 'added', id });
    });
  }

  function askDelete(serie: Serie) {
    setToDelete(serie);
    setConfirming(true);
  }

  function confirmDelete() {
    if (!toDelete) return;
    void action.run('remove', async () => {
      try {
        await remove(toDelete);
        setLast({ kind: 'removed', id: toDelete.id });
      } finally {
        focusToggle.current = true;
        setConfirming(false);
      }
    });
  }

  return (
    <section className="bv-card" aria-labelledby={headingId} data-tour="series">
      <CollapseHeading
        id={headingId}
        panelId={panelId}
        open={open}
        onToggle={() => setOpen((prev) => !prev)}
        toggleRef={toggleRef}
        icon="barbell"
        hint="Cada serie te acerca a tu próximo RM. Anotá repeticiones y carga."
      >
        {series.length > 0 ? `Mis Series · ${series.length}` : 'Mis Series'}
      </CollapseHeading>
      {/* Fuera del panel: se ve también con la sección cerrada. */}
      {risen && (
        <div className="bv-series__risen">
          <p id={risenId}>{risenText(risen)}</p>
          <Button
            full
            aria-describedby={risenId}
            onClick={() =>
              onSaveAsRm({
                rmKg: risen.rmKg,
                date: todayLocal(),
                comment: estimateComment(risen.serie.kg, risen.serie.reps),
              })
            }
          >
            Guardar como RM
          </Button>
        </div>
      )}
      {/* `hidden` y no desmontar: cerrar no borra lo tipeado. */}
      <div className="bv-stack bv-collapse__panel" id={panelId} hidden={!open}>
        {action.error && <Alert announce>{action.error.message}</Alert>}
        {canAddSerie(series.length) ? (
          <form
            ref={formRef}
            className="bv-stack"
            noValidate
            onSubmit={handleSubmit}
            onKeyDown={advanceOnEnter}
          >
            <div className="bv-series__fields">
              <Field label="Repeticiones" error={action.fields.reps}>
                {(control) => (
                  <input
                    {...control}
                    ref={repsRef}
                    name="serie-reps"
                    inputMode="numeric"
                    autoComplete="off"
                    enterKeyHint="next"
                    placeholder="Ej: 5"
                    value={values.reps}
                    onChange={(event) => change({ reps: event.target.value })}
                  />
                )}
              </Field>
              <Field label="Carga (kg)" error={action.fields.kg}>
                {(control) => (
                  <input
                    {...control}
                    name="serie-kg"
                    inputMode="decimal"
                    autoComplete="off"
                    enterKeyHint="done"
                    placeholder="Ej: 80"
                    value={values.kg}
                    onChange={(event) => change({ kg: event.target.value })}
                  />
                )}
              </Field>
            </div>
            <Button type="submit" full loading={action.busy === 'add'}>
              Agregar serie
            </Button>
          </form>
        ) : (
          <p className="bv-series__full" ref={fullRef} tabIndex={-1}>
            Llegaste a las {LIMITS.series.perRm} series de este RM. Borrá una para agregar otra.
          </p>
        )}
        {/* La región va siempre; la `key` hace que un texto repetido se vuelva a anunciar. */}
        <div role="status" className="bv-sr-only">
          {shownId !== null && (
            <p key={shownId}>
              {risen?.serie.id === shownId
                ? `Serie agregada. ${risenText(risen)}`
                : 'Serie agregada.'}
            </p>
          )}
          {last?.kind === 'removed' && <p key={last.id}>Serie borrada.</p>}
        </div>
        {series.length > 0 && (
          <SeriesList
            label="Series cargadas"
            series={series}
            action={(serie) => (
              <IconButton
                label={`Borrar serie de ${serieText(serie)}`}
                tone="danger"
                onClick={() => askDelete(serie)}
              >
                <Icon name="trash" />
              </IconButton>
            )}
          />
        )}
      </div>
      <ConfirmDialog
        open={confirming}
        title="¿Borrar esta serie?"
        message={
          toDelete
            ? `Se borra la serie de ${serieText(toDelete)} del ${formatDate(toDelete.date)}.`
            : ''
        }
        confirmLabel="Borrar"
        loading={action.busy === 'remove'}
        onConfirm={confirmDelete}
        onCancel={() => setConfirming(false)}
      />
    </section>
  );
}
