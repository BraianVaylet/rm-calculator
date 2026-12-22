import type { ReactNode, Ref } from 'react';
import { Link } from 'react-router';
import { Icon } from './Icons';
import { Skeleton } from './Skeleton';

type PageHeaderProps = {
  /** El único `h1` de la pantalla. `null` mientras no se sabe: va un esqueleto. */
  title: string | null;
  /** La pantalla de arriba, no el historial: un link directo también tiene a dónde volver. */
  back: { to: string; label: string };
  /** `IconButton` o links propios de la pantalla. */
  actions?: ReactNode;
  /** Para llevar el foco al título cuando la vista cambia sin cambiar de ruta. */
  titleRef?: Ref<HTMLHeadingElement>;
};

/** Encabezado de toda pantalla con sesión menos el inicio (USO-A14). */
export function PageHeader({ title, back, actions, titleRef }: PageHeaderProps) {
  return (
    <header className="bv-header">
      <div className="bv-header__inner bv-header__inner--page">
        <Link to={back.to} className="bv-icon-button bv-header__back" aria-label={back.label}>
          <Icon name="chevron-left" />
        </Link>
        {title === null ? (
          <Skeleton height={22} width="50%" />
        ) : (
          <h1 ref={titleRef} className="title-md bv-header__title" tabIndex={-1}>
            {title}
          </h1>
        )}
        {actions && <div className="bv-header__actions">{actions}</div>}
      </div>
    </header>
  );
}
