import { type ReactNode, type Ref, useId } from 'react';
import { Icon, type IconName } from './Icons';

type CollapseHeadingProps = {
  /** Id del título: nombra a la sección. */
  id: string;
  /** Id del panel que muestra u oculta. */
  panelId: string;
  open: boolean;
  onToggle: () => void;
  icon: IconName;
  /** Para qué sirve la sección: se ve también cerrada. */
  hint: string;
  headingRef?: Ref<HTMLHeadingElement>;
  toggleRef?: Ref<HTMLButtonElement>;
  children: ReactNode;
};

/** Título de una card plegable del detalle: es el botón que abre y cierra su panel. */
export function CollapseHeading({
  id,
  panelId,
  open,
  onToggle,
  icon,
  hint,
  headingRef,
  toggleRef,
  children,
}: CollapseHeadingProps) {
  const hintId = useId();
  return (
    <div className="bv-collapse__head">
      {/* Con `headingRef` el título recibe el foco desde el código, nunca con Tab. */}
      <h2
        className="bv-card__title"
        id={id}
        ref={headingRef}
        tabIndex={headingRef ? -1 : undefined}
      >
        <button
          ref={toggleRef}
          type="button"
          className="bv-collapse__toggle"
          aria-expanded={open}
          aria-controls={panelId}
          aria-describedby={hintId}
          onClick={onToggle}
        >
          <Icon name={icon} size={20} className="bv-collapse__icon" />
          <span className="bv-collapse__label">{children}</span>
          <Icon name="chevron-right" />
        </button>
      </h2>
      <p className="caption bv-collapse__hint" id={hintId}>
        {hint}
      </p>
    </div>
  );
}
