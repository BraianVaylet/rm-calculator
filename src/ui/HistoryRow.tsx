import { entryValue } from '../domain/entries';
import { formatChange, formatDate, formatNumber } from '../domain/format';
import type { RmEntry } from '../domain/models';

type HistoryRowProps = {
  entry: RmEntry;
  gimnastico: boolean;
  /** Es el registro vigente (el más nuevo): lleva el badge. */
  current: boolean;
  /** Es la base elegida para la calculadora: lleva el acento. */
  selected: boolean;
  /** Diferencia con el registro anterior por fecha (USO-A9); `null` si no hay con qué comparar. */
  change?: number | null;
  onSelect: (entry: RmEntry) => void;
};

/** Registro del historial (REG-A9). Seleccionado ≠ vigente: pueden no coincidir. */
export function HistoryRow({
  entry,
  gimnastico,
  current,
  selected,
  change = null,
  onSelect,
}: HistoryRowProps) {
  // EJE-A16: el modo decide qué valor se lee; el registro no se reescribe.
  const value = entryValue(entry, gimnastico);
  return (
    <button
      type="button"
      className="bv-hrow"
      aria-pressed={selected}
      onClick={() => onSelect(entry)}
    >
      <span className="bv-hrow__main">
        <span className="bv-hrow__date bv-num">{formatDate(entry.date)}</span>
        {current && <span className="bv-badge">Vigente</span>}
        {entry.comment && <span className="bv-hrow__comment">{entry.comment}</span>}
      </span>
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
    </button>
  );
}
