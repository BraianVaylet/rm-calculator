import { parseDecimal } from './format';
import { LIMITS } from './limits';

// Spec 005 tech §1–2.

export const PRESET_PCTS = [65, 75, 80, 85, 90, 95] as const;
export const DEFAULT_PCT = 80;
export const ROUND_OPTIONS = ['exact', 'approx'] as const;
export type RoundOption = (typeof ROUND_OPTIONS)[number];
/** «Aproximado»: al 0,5 kg más cercano (CAL-A5, DEC-4). */
export const APPROX_STEP = 0.5;
export const DEFAULT_ROUND: RoundOption = 'approx';

const CUSTOM_PCT_ERROR = 'Ingresá un porcentaje entre 1 y 200';

export function percentWeight(rmKg: number, pct: number): number {
  return (rmKg * pct) / 100;
}

/** Redondea al paso y limpia residuos binarios (56.25000000000001 → 56.25). */
export function roundTo(value: number, step: number | null): number {
  if (!step) return value;
  const rounded = Math.round(value / step) * step;
  return Math.round(rounded * 100) / 100;
}

/** Preferencia guardada (`bv-round`) → opción válida; cualquier otra (también 1,25 / 2,5 / 5 de la v1) → Aproximado. */
export function parseRoundOption(value: string | null): RoundOption {
  return ROUND_OPTIONS.find((option) => option === value) ?? DEFAULT_ROUND;
}

export type CalculatorInput = {
  rmKg: number | null;
  pct: number;
  custom: string;
  round: RoundOption;
};

export type CalculatorState = {
  activePct: number;
  exact: number;
  /** `null` si el % personalizado es inválido: la UI muestra "—". */
  result: number | null;
  showExact: boolean;
  customError: string | null;
  chips: { pct: number; weight: number; active: boolean }[];
};

export function calculate({ rmKg, pct, custom, round }: CalculatorInput): CalculatorState {
  const base = rmKg ?? 0;
  const step = round === 'exact' ? null : APPROX_STEP;
  const hasCustom = custom.trim() !== '';
  const customNum = hasCustom ? parseDecimal(custom) : null;
  const customValid =
    !hasCustom || (customNum != null && customNum > 0 && customNum <= LIMITS.customPct.max);

  const activePct = hasCustom && customValid && customNum != null ? customNum : pct;
  const exact = percentWeight(base, activePct);
  const rounded = roundTo(exact, step);

  return {
    activePct,
    exact,
    result: customValid ? rounded : null,
    showExact: customValid && Math.abs(rounded - exact) > 0.004,
    customError: customValid ? null : CUSTOM_PCT_ERROR,
    chips: PRESET_PCTS.map((p) => ({
      pct: p,
      weight: roundTo(percentWeight(base, p), step),
      active: !hasCustom && p === pct,
    })),
  };
}
