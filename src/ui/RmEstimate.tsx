import { useId, useState } from 'react';
import { estimateComment, estimateState } from '../domain/estimate';
import { formatNumber, todayLocal } from '../domain/format';
import { Button } from './Button';
import { CollapseHeading } from './CollapseHeading';
import { Field } from './Field';

type RmEstimateProps = {
  /** El ejercicio tiene RM vigente: al registrar el primero, la sección se cierra (EST-A4). */
  hasRm: boolean;
  onSaveAsRm: (prefill: { rmKg: number; date: string; comment: string }) => void;
};

/** Sección «Estimación de RM» del detalle (spec 010). No escribe nada. */
export function RmEstimate({ hasRm, onSaveAsRm }: RmEstimateProps) {
  const headingId = useId();
  const panelId = useId();
  const resultId = useId();
  const tooHeavyId = useId();
  // EST-A4: siempre arranca cerrada; no se recuerda entre visitas.
  const [open, setOpen] = useState(false);
  // Al registrar el primer RM se cierra. Perderlo no la reabre (edge case de CAT-A10).
  const [hadRm, setHadRm] = useState(hasRm);
  if (hasRm !== hadRm) {
    setHadRm(hasRm);
    if (hasRm) setOpen(false);
  }
  const [kgText, setKgText] = useState('');
  const [repsText, setRepsText] = useState('');
  // EST-A3: el error se muestra después de salir del campo; corregido, se va al tipear.
  const [touched, setTouched] = useState({ kg: false, reps: false });
  const state = estimateState(kgText, repsText);

  return (
    <section className="bv-card bv-estimate" aria-labelledby={headingId} data-tour="estimate">
      <CollapseHeading
        id={headingId}
        panelId={panelId}
        open={open}
        onToggle={() => setOpen((prev) => !prev)}
        icon="calculator"
        hint="Una serie alcanza para estimar tu RM y tener un punto de partida."
      >
        Estimación de RM
      </CollapseHeading>
      {/* `hidden` y no desmontar: cerrar no borra lo tipeado. */}
      <div className="bv-stack bv-collapse__panel" id={panelId} hidden={!open}>
        <Field label="Peso levantado (kg)" error={touched.kg ? state.errors.kg : null}>
          {(control) => (
            <input
              {...control}
              name="estimate-kg"
              inputMode="decimal"
              autoComplete="off"
              enterKeyHint="next"
              placeholder="Ej: 80"
              value={kgText}
              onChange={(event) => setKgText(event.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, kg: true }))}
            />
          )}
        </Field>
        <Field label="Repeticiones" error={touched.reps ? state.errors.reps : null}>
          {(control) => (
            <input
              {...control}
              name="estimate-reps"
              inputMode="numeric"
              autoComplete="off"
              enterKeyHint="done"
              placeholder="Ej: 5"
              value={repsText}
              onChange={(event) => setRepsText(event.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, reps: true }))}
            />
          )}
        </Field>
        <div className="bv-estimate__result">
          <p className="bv-base__label" id={resultId}>
            RM estimado
          </p>
          <output className="bv-estimate__value bv-num" aria-labelledby={resultId}>
            {state.result === null ? '—' : `${formatNumber(state.result)} kg`}
          </output>
        </div>
        {state.result !== null && !state.canSave && (
          <p className="caption bv-estimate__warning" id={tooHeavyId}>
            El RM estimado supera los 1000 kg.
          </p>
        )}
        <Button
          full
          disabled={!state.canSave}
          aria-describedby={state.result !== null && !state.canSave ? tooHeavyId : undefined}
          onClick={() => {
            // canSave ⇒ kg, reps y result no son null.
            if (state.result === null || state.kg === null || state.reps === null) return;
            onSaveAsRm({
              rmKg: state.result,
              date: todayLocal(),
              comment: estimateComment(state.kg, state.reps),
            });
          }}
        >
          Guardar como RM
        </Button>
      </div>
    </section>
  );
}
