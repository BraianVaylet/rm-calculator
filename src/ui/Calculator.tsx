import { useState } from 'react';
import { calculate, DEFAULT_PCT, type RoundOption } from '../domain/calculator';
import { useRounding } from '../hooks/useRounding';
import { Card } from './Card';
import { Field } from './Field';
import { LoadDial } from './LoadDial';
import { PercentGrid } from './PercentGrid';
import { Segmented } from './Segmented';

const ROUND_CHOICES: readonly { value: RoundOption; label: string }[] = [
  { value: 'exact', label: 'Exacto' },
  { value: '1.25', label: '1,25' },
  { value: '2.5', label: '2,5' },
  { value: '5', label: '5' },
];

/**
 * Calculadora de carga (spec 005). Todo se deriva de `calculate()` en cada
 * render: sin red ni efectos (CAL-A10), y un RM nuevo recalcula al instante.
 */
export function Calculator({ rmKg }: { rmKg: number }) {
  const [pct, setPct] = useState<number>(DEFAULT_PCT);
  const [custom, setCustom] = useState('');
  const [round, setRound] = useRounding();
  const state = calculate({ rmKg, pct, custom, round });

  const selectPreset = (next: number) => {
    setPct(next);
    setCustom(''); // CAL-A4: el chip manda.
  };

  return (
    <section className="bv-stack" aria-label="Carga calculada">
      <LoadDial
        pct={state.activePct}
        rmKg={rmKg}
        result={state.result}
        exact={state.showExact ? state.exact : null}
      />
      <PercentGrid chips={state.chips} onSelect={selectPreset} />
      <Card>
        <div className="bv-stack">
          <Field label="Porcentaje personalizado" suffix="%" error={state.customError}>
            {(control) => (
              <input
                {...control}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                enterKeyHint="done"
                placeholder="Ej: 72,5"
                value={custom}
                onChange={(event) => setCustom(event.target.value)}
              />
            )}
          </Field>
          <div className="bv-field">
            <span className="bv-field__label" aria-hidden="true">
              Redondeo (kg)
            </span>
            <Segmented
              label="Redondeo (kg)"
              options={ROUND_CHOICES}
              value={round}
              onChange={setRound}
              full
            />
          </div>
        </div>
      </Card>
    </section>
  );
}
