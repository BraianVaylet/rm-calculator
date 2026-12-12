import { Link } from 'react-router';
import { Icon } from './Icons';

type BackLinkProps = {
  to: string;
  /** Nombre de la pantalla de destino («Ejercicios»), nunca «Volver». */
  children: string;
};

export function BackLink({ to, children }: BackLinkProps) {
  return (
    <Link to={to} className="bv-back">
      <Icon name="chevron-left" />
      {children}
    </Link>
  );
}
