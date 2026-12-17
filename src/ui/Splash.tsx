import { BRAND } from '../domain/brand';
import { Logo } from './Logo';

// Pantalla de inicio (MEJ-A14): mientras se resuelve la sesión. index.html pinta el
// mismo marcado antes del JavaScript (`splashHtml` en src/build/brandHtml.ts); si
// cambia uno, cambia el otro (lo cuida Splash.test.tsx).
export function Splash() {
  return (
    <div className="bv-splash" role="status" aria-label="Cargando">
      <Logo decorative />
      <p className="bv-splash__name">
        <span className="bv-splash__line">{BRAND.name}</span>
        <span className="bv-splash__line">{BRAND.motto}</span>
      </p>
    </div>
  );
}
