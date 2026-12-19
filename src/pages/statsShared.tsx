import { Skeleton } from '../ui/Skeleton';

// Piezas de «Estadísticas» que usan «Mías» (Stats.tsx) y «Atletas» (StatsAthletes.tsx).

export const STATUS_TEXT = {
  single: 'Una sola marca',
  stale: 'Sin marcas en el período',
} as const;

/** Esqueletos de primera carga, del alto de la fila o card que reemplazan. */
export function Loading({ height = 81 }: { height?: number }) {
  return (
    <div className="bv-stack bv-stack--tight" aria-busy="true">
      <Skeleton height={height} radius="lg" />
      <Skeleton height={height} radius="lg" />
    </div>
  );
}
