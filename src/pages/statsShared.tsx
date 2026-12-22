import { type RefObject, useEffect } from 'react';
import type { AppError } from '../domain/errors';
import { formatDateTime } from '../domain/format';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Skeleton } from '../ui/Skeleton';

// Piezas de «Estadísticas» que comparten «Mías» (Stats.tsx) y «Atletas», por atleta
// (StatsAthletes.tsx) y por ejercicio (StatsExercises.tsx). Las de lectura las usa también el
// código de acceso (AccessAdmin.tsx).

export const STATUS_TEXT = {
  single: 'Una sola marca',
  stale: 'Sin marcas en el período',
} as const;

/** ACC-A13: en lugar de «no hay marcas», que sería falso. */
export const NOBODY_ENABLED = 'Todavía nadie cargó el código de acceso.';

/** ATL-A7: el admin sabe que lo de hoy puede faltar y de cuándo es lo que ve. */
export function LastUpdate({ readAt }: { readAt: number | undefined }) {
  if (readAt === undefined) return null;
  return (
    <p className="bv-page-hint">
      Los datos se actualizan una vez por día. Última actualización: {formatDateTime(readAt)}.
    </p>
  );
}

/** LEC-A6: no hay nada guardado que mostrar, así que se puede volver a intentar. */
export function ReadError({
  error,
  retrying,
  onRetry,
  titleRef,
}: {
  error: AppError;
  retrying: boolean;
  onRetry: () => void;
  titleRef: RefObject<HTMLHeadingElement | null>;
}) {
  // Si la lectura sale bien, el botón se va con el foco adentro: pasa al título.
  useEffect(
    () => () => {
      if (document.activeElement === document.body) titleRef.current?.focus();
    },
    [titleRef],
  );
  return (
    <>
      <Alert announce>{error.message}</Alert>
      <Button variant="secondary" loading={retrying} onClick={onRetry}>
        Reintentar
      </Button>
    </>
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
