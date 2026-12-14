import { useId } from 'react';
import { Button } from './Button';

type OrphanNoticeProps = {
  /** «Conservar» en curso. */
  keeping: boolean;
  onKeep: () => void;
  onRemove: () => void;
};

/** Aviso arriba del detalle de un ejercicio que el profe borró (CAT-A14). */
export function OrphanNotice({ keeping, onKeep, onRemove }: OrphanNoticeProps) {
  const titleId = useId();
  return (
    <section className="bv-card bv-orphan" aria-labelledby={titleId}>
      <h2 className="bv-card__title" id={titleId}>
        El profe eliminó este ejercicio
      </h2>
      <p className="bv-card__text">
        Tus marcas siguen guardadas. Podés conservarlo como ejercicio tuyo o eliminarlo.
      </p>
      <div className="bv-form-actions">
        <Button full loading={keeping} onClick={onKeep}>
          Conservar
        </Button>
        <Button variant="danger" full onClick={onRemove}>
          Eliminar
        </Button>
      </div>
    </section>
  );
}
