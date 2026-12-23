import { type ReactNode, useId, useState } from 'react';
import { entryValue } from '../domain/entries';
import { formatChange, formatDate, formatNumber } from '../domain/format';
import { type RmWithSeries, seriesCountText } from '../domain/series';
import { Icon } from './Icons';
import { SeriesList } from './SeriesList';

type HistoryRowProps = {
  entry: RmWithSeries;
  gimnastico: boolean;
  /** Es el registro vigente (el más nuevo): lleva el badge. */
  current: boolean;
  /** Diferencia con el registro anterior por fecha (USO-A9); `null` si no hay con qué comparar. */
  change?: number | null;
  /** Editar y borrar, al costado: en los del catálogo (CAT-A9). */
  actions?: ReactNode;
};

/** Registro del historial (REG-A9). Con series, es el botón que las despliega (SER-A8). */
export function HistoryRow({
  entry,
  gimnastico,
  current,
  change = null,
  actions,
}: HistoryRowProps) {
  const panelId = useId();
  const [open, setOpen] = useState(false);
  // EJE-A16: el modo decide qué valor se lee; el registro no se reescribe.
  const value = entryValue(entry, gimnastico);
  const date = formatDate(entry.date);
  const count = gimnastico ? 0 : entry.series.length;

  // Los espacios separan los datos en el nombre del botón; en pantalla los separa el flex.
  const content = (
    <>
      <span className="bv-hrow__main">
        <span className="bv-hrow__date bv-num">{date}</span>{' '}
        {current && <span className="bv-badge">Vigente</span>}{' '}
        {entry.comment && <span className="bv-hrow__comment">{entry.comment}</span>}{' '}
        {count > 0 && (
          <span className="bv-hrow__series">
            {seriesCountText(count)}
            <Icon name="chevron-right" />
          </span>
        )}
      </span>{' '}
      <span className="bv-hrow__value">
        {value == null ? '—' : formatNumber(value)}
        <span className="bv-row__unit">{gimnastico ? ' reps' : ' kg'}</span>
        {change !== null && (
          <>
            {' '}
            <span className="bv-hrow__change">
              {formatChange(change, gimnastico ? 'reps' : 'kg')}
            </span>
          </>
        )}
      </span>
    </>
  );

  return (
    <>
      <div className={actions ? 'bv-hrow-line bv-hrow-line--actions' : 'bv-hrow-line'}>
        {count > 0 ? (
          <button
            type="button"
            className="bv-hrow"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((prev) => !prev)}
          >
            {content}
          </button>
        ) : (
          <div className="bv-hrow">{content}</div>
        )}
        {actions}
      </div>
      {count > 0 && (
        <div className="bv-hrow-series" id={panelId} hidden={!open}>
          {open && <SeriesList label={`Series del RM del ${date}`} series={entry.series} />}
        </div>
      )}
    </>
  );
}
