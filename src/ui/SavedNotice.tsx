import { useEffect } from 'react';
import { changeFromPrevious, entryValue } from '../domain/entries';
import { formatChange } from '../domain/format';
import type { RmEntry } from '../domain/models';
import { Icon } from './Icons';

export const SAVED_NOTICE_MS = 6000;

/**
 * Texto del aviso para el registro `id` (USO-A7); `null` si todavía no está en la lista.
 * Compara con el anterior por fecha, que puede no ser el vigente.
 */
export function savedMessage(
  entries: readonly RmEntry[],
  id: string,
  gimnastico: boolean,
): string | null {
  const saved = entries.find((entry) => entry.id === id);
  if (!saved) return null;
  const change = changeFromPrevious(entries, id, gimnastico);
  if (change === 0) return 'Guardado: igual que tu marca anterior.';
  if (change !== null) {
    return `Guardado: ${formatChange(change, gimnastico ? 'reps' : 'kg')} contra tu marca anterior.`;
  }
  const first = entries.length === 1 && entryValue(saved, gimnastico) !== null;
  return first ? 'Guardado. Es tu primera marca.' : 'Guardado.';
}

type SavedNoticeProps = {
  text: string | null;
  /** Pasó el tiempo del aviso. Referencia estable: si cambia, el tiempo arranca de nuevo. */
  onExpire: () => void;
  /** Ofrecimiento de compartir (COM-A5). Con él, el aviso queda hasta que se responde. */
  offer?: { question: string; onAccept: () => void; onDecline: () => void } | null;
};

/** Confirmación de lo guardado, abajo y sin robar el foco (USO-A7). */
export function SavedNotice({ text, onExpire, offer = null }: SavedNoticeProps) {
  const waits = offer !== null;
  useEffect(() => {
    if (text === null || waits) return;
    const timer = setTimeout(onExpire, SAVED_NOTICE_MS);
    return () => clearTimeout(timer);
  }, [text, waits, onExpire]);

  const shown = text !== null;
  // La región va siempre: un lector de pantalla anuncia lo que aparece adentro. Los botones
  // quedan afuera: son para responder, no parte del anuncio.
  return (
    <div className="bv-saved" data-shown={shown ? '' : undefined}>
      <div role="status">
        {shown && (
          <p className="bv-saved__text">
            <Icon name="check" />
            <span>{text}</span>
          </p>
        )}
        {shown && offer && (
          <>
            {' '}
            <p className="bv-saved__question">{offer.question}</p>
          </>
        )}
      </div>
      {shown && offer && (
        <div className="bv-saved__actions">
          <button type="button" className="bv-saved__action" onClick={offer.onDecline}>
            Ahora no
          </button>
          <button type="button" className="bv-saved__action" data-main="" onClick={offer.onAccept}>
            <Icon name="share" />
            Compartir
          </button>
        </div>
      )}
    </div>
  );
}
