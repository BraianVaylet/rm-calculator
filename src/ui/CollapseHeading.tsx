import type { ReactNode, Ref } from 'react';
import { Icon } from './Icons';

type CollapseHeadingProps = {
  /** Id del título: nombra a la sección. */
  id: string;
  /** Id del panel que muestra u oculta. */
  panelId: string;
  open: boolean;
  onToggle: () => void;
  /** Adorno del título: se ve, no se lee en voz alta. */
  emoji?: string;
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
  emoji,
  headingRef,
  toggleRef,
  children,
}: CollapseHeadingProps) {
  return (
    // Con `headingRef` el título recibe el foco desde el código, nunca con Tab.
    <h2 className="bv-card__title" id={id} ref={headingRef} tabIndex={headingRef ? -1 : undefined}>
      <button
        ref={toggleRef}
        type="button"
        className="bv-collapse__toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
      >
        <span>
          {emoji && <span aria-hidden="true">{emoji} </span>}
          {children}
        </span>
        <Icon name="chevron-right" />
      </button>
    </h2>
  );
}
