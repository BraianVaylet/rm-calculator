import type { CalculatorState } from '../domain/calculator';
import { formatNumber } from '../domain/format';

type PercentGridProps = {
  /** Tal cual los devuelve `calculate`: pesos ya redondeados y el activo marcado. */
  chips: CalculatorState['chips'];
  onSelect: (pct: number) => void;
};

/**
 * Los seis presets de CAL-A3 en 3×2. Manda el peso (USO-A5). Sin marca de nivel (v2): el
 * nivel está en el dial.
 */
export function PercentGrid({ chips, onSelect }: PercentGridProps) {
  return (
    <div className="bv-pct-grid" data-tour="percents">
      {chips.map((chip) => (
        <button
          key={chip.pct}
          type="button"
          className="bv-pct"
          aria-pressed={chip.active}
          onClick={() => onSelect(chip.pct)}
        >
          <span className="bv-pct__pct">{formatNumber(chip.pct)} %</span>
          <span className="bv-pct__kg">
            {formatNumber(chip.weight)}
            <span className="bv-pct__unit"> kg</span>
          </span>
        </button>
      ))}
    </div>
  );
}
