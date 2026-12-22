import { formatDateTime } from '../domain/format';
import { Skeleton } from '../ui/Skeleton';

// Piezas de «Estadísticas» que comparten «Mías» (Stats.tsx) y «Atletas», por atleta
// (StatsAthletes.tsx) y por ejercicio (StatsExercises.tsx).

export const STATUS_TEXT = {
  single: 'Una sola marca',
  stale: 'Sin marcas en el período',
} as const;

/** ATL-A7: el admin sabe que lo de hoy puede faltar y de cuándo es lo que ve. */
export function LastUpdate({ readAt }: { readAt: number | undefined }) {
  if (readAt === undefined) return null;
  return (
    <p className="bv-page-hint">
      Los datos se actualizan una vez por día. Última actualización: {formatDateTime(readAt)}.
    </p>
  );
}

/** Esqueletos de primera carga, del alto de la fila o card que reemplazan. */
export function Loading({ height = 81 }: { height?: number }) {
  return (
    <div className="bv-stack bv-stack--tight" aria-busy="true">
      <Skeleton height={height} radius="lg" />
      <Skeleton height={height} radius="lg" />
    </div>
  );
}
