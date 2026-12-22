import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { BRAND } from '../domain/brand';
import { Icon } from './Icons';
import { Logo } from './Logo';

type AppHeaderProps = {
  /** Botón de instalar la PWA cuando aplica (spec 007, FE-8). */
  install?: ReactNode;
};

// USO-A13: logo al inicio, instalar · estadísticas · cuenta. Sin título de página.
export function AppHeader({ install }: AppHeaderProps) {
  return (
    <header className="bv-header">
      <div className="bv-header__inner">
        <Link to="/" className="bv-header__brand">
          <Logo decorative />
          <span className="bv-header__name">{BRAND.name}</span>
        </Link>
        <div className="bv-header__actions">
          {install}
          <Link to="/estadisticas" className="bv-icon-button" aria-label="Estadísticas">
            <Icon name="chart" />
          </Link>
          <Link to="/cuenta" className="bv-icon-button" aria-label="Tu cuenta">
            <Icon name="user" />
          </Link>
        </div>
      </div>
    </header>
  );
}
