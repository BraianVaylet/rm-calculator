import { formatNumber } from '../domain/format';
import { loadLevel } from '../domain/load';

const RADIUS = 115;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

type LoadDialProps = {
  /** Porcentaje activo (preset o personalizado). */
  pct: number;
  /** RM base del cálculo. */
  rmKg: number;
  /** Peso ya redondeado; `null` si el % personalizado es inválido. */
  result: number | null;
  /** El exacto, solo si el redondeo lo cambió (CAL-A6); `null` lo oculta. */
  exact: number | null;
};

/** Resultado de la calculadora (CAL-A6/A7): el arco da la magnitud; el centro, la cifra. */
export function LoadDial({ pct, rmKg, result, exact }: LoadDialProps) {
  const { level, label } = loadLevel(pct);
  // 0 → 100 % llena el círculo; por encima queda completo.
  const filled = Math.min(Math.max(pct, 0), 100) / 100;
  const offset = CIRCUMFERENCE * (1 - filled);
  const eyebrow = `${formatNumber(pct)} % de ${formatNumber(rmKg)} kg`;
  const value = result == null ? '—' : formatNumber(result);
  const spoken = result == null ? 'sin resultado' : `${value} kg`;

  return (
    <div className="bv-dial-block" data-tour="dial">
      <div
        className="bv-dial"
        role="img"
        aria-label={`${eyebrow}: ${spoken}, carga nivel ${level}`}
      >
        <svg viewBox="0 0 240 240" aria-hidden="true" focusable="false">
          <circle className="bv-dial__grid" cx="120" cy="120" r="100" />
          <circle className="bv-dial__track" cx="120" cy="120" r={RADIUS} />
          <circle
            className="bv-dial__arc"
            data-level={level}
            cx="120"
            cy="120"
            r={RADIUS}
            strokeDasharray={CIRCUMFERENCE.toFixed(2)}
            strokeDashoffset={offset.toFixed(2)}
            transform="rotate(-90 120 120)"
          />
        </svg>
        <div className="bv-dial__center">
          <p className="bv-dial__eyebrow">{eyebrow}</p>
          <p className="bv-dial__value">{value}</p>
          <p className="bv-dial__unit">kg</p>
          {exact != null && <p className="bv-dial__exact">exacto: {formatNumber(exact)} kg</p>}
        </div>
      </div>
      <span className="bv-chip" data-level={level}>
        <span className="bv-chip__dot" />
        Nivel {level} · carga {label.toLowerCase()}
      </span>
    </div>
  );
}
