// design-system/03-carga.md: cinco escalones discretos. Los umbrales son del
// producto: si cambian, cambian acá. Por encima de 100 % el nivel queda en 5.

export type LoadLevel = 1 | 2 | 3 | 4 | 5;

const LOAD_LEVELS: readonly { max: number; level: LoadLevel; label: string }[] = [
  { max: 60, level: 1, label: 'Liviana' },
  { max: 75, level: 2, label: 'Moderada' },
  { max: 85, level: 3, label: 'Media' },
  { max: 94, level: 4, label: 'Pesada' },
  { max: Number.POSITIVE_INFINITY, level: 5, label: 'Máxima' },
];

export function loadLevel(pct: number): { level: LoadLevel; label: string } {
  const hit = LOAD_LEVELS.find((l) => pct <= l.max) ?? { level: 5 as const, label: 'Máxima' };
  return { level: hit.level, label: hit.label };
}

/** La palabra de un nivel ya conocido (p. ej. para la escala de cinco pasos). */
export function loadLabel(level: LoadLevel): string {
  return LOAD_LEVELS.find((l) => l.level === level)?.label ?? 'Máxima';
}
