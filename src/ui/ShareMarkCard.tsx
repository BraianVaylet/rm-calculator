import { useId } from 'react';
import { BOX } from '../domain/brand';
import { Icon } from './Icons';

type ShareMarkCardProps = {
  gimnastico: boolean;
  onShare: () => void;
};

/**
 * Compartir la marca vigente (COM-A4): una card del detalle que es toda botón. El nombre
 * accesible es solo el título; la línea va como descripción, como en `ActionRow`.
 */
export function ShareMarkCard({ gimnastico, onShare }: ShareMarkCardProps) {
  const id = useId();
  const titleId = `${id}-title`;
  const hintId = `${id}-hint`;
  const mark = gimnastico ? 'marca' : 'RM';
  return (
    <button
      type="button"
      className="bv-card bv-share-card"
      aria-labelledby={titleId}
      aria-describedby={hintId}
      data-tour="share"
      onClick={onShare}
    >
      <span className="bv-share-card__head">
        <Icon name="share" size={20} />
        <span className="bv-card__title" id={titleId}>
          Compartir mi {mark}
        </span>
      </span>
      <span className="caption bv-share-card__hint" id={hintId}>
        Compartí tu {mark} en otras apps, obtené una captura de tu {mark} y no te olvides de
        etiquetar a {BOX.name}.
      </span>
    </button>
  );
}
