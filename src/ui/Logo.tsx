import { BRAND, LOGO } from '../domain/brand';

type LogoProps = {
  /** `md` (36px, header) o `lg` (52px, auth). La pantalla de inicio lo agranda por CSS. */
  size?: 'md' | 'lg';
  /** Ocultarlo a lectores de pantalla cuando el nombre ya está escrito al lado. */
  decorative?: boolean;
};

// design-system/components/Logo (MEJ-A13): los dedos cruzados en contorno. El trazo
// es `ink` y el fondo es el `base` de la pantalla, así hay dos versiones solas: negro
// sobre blanco en claro y blanco sobre negro en oscuro.
export function Logo({ size = 'md', decorative = false }: LogoProps) {
  return (
    <svg
      className={size === 'lg' ? 'bv-logo bv-logo--lg' : 'bv-logo'}
      viewBox={LOGO.viewBox}
      focusable="false"
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : BRAND.name}
      aria-hidden={decorative ? true : undefined}
    >
      <g
        className="bv-logo__hand"
        transform={LOGO.transform}
        fill="none"
        strokeWidth={LOGO.strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {LOGO.paths.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    </svg>
  );
}
