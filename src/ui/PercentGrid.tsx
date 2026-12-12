import type { CalculatorState } from '../domain/calculator';
import { formatNumber } from '../domain/format';
import { loadLevel } from '../domain/load';

type PercentGridProps = {
  /** Tal cual los devuelve `calculate`: pesos ya redondeados y el activo marcado. */
  chips: CalculatorState['chips'];
  onSelect: (pct: number) => void;
};

/** Los seis presets de CAL-A3 en 3×2. El tick es orientación; la etiqueta de nivel está en el dial. */
export function PercentGrid({ chips, onSelect }: PercentGridProps) {
  return (
    <div className="bv-pct-grid">
      {chips.map((chip) => (
        <button
          key={chip.pct}
          type="button"
          className="bv-pct"
          aria-pressed={chip.active}
          onClick={() => onSelect(chip.pct)}
        >
          <span className="bv-pct__pct">{formatNumber(chip.pct)} %</span>
          <span className="bv-pct__kg">{formatNumber(chip.weight)} kg</span>
          <span
            className="bv-pct__tick"
            data-level={loadLevel(chip.pct).level}
            aria-hidden="true"
          />
        </button>
      ))}
    </div>
  );
}
