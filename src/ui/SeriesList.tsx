import type { ReactNode } from 'react';
import { formatDate } from '../domain/format';
import { newestFirst, type Serie, serieText } from '../domain/series';

type SeriesListProps = {
  label: string;
  /** En el orden en que se cargaron; se muestran de la más nueva a la más vieja. */
  series: readonly Serie[];
  /** Acción de cada fila: el tacho, solo en las del RM vigente (SER-A5, A8). */
  action?: (serie: Serie) => ReactNode;
};

/** Las series de un RM: «5 × 80 kg» y su fecha. */
export function SeriesList({ label, series, action }: SeriesListProps) {
  return (
    <ul className="bv-series bv-list" aria-label={label}>
      {newestFirst(series).map((serie) => (
        <li key={serie.id} className="bv-series__row">
          <span className="bv-series__value">{serieText(serie)}</span>
          <span className="bv-series__date">{formatDate(serie.date)}</span>
          {action?.(serie)}
        </li>
      ))}
    </ul>
  );
}
