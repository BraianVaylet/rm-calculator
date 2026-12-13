import { BRAND } from '../domain/brand';

type LogoProps = {
  /** `md` (36px, header) o `lg` (52px, auth). */
  size?: 'md' | 'lg';
  /** Ocultarlo a lectores de pantalla cuando el nombre ya está escrito al lado. */
  decorative?: boolean;
};

// design-system/components/Logo: geometría fija, cada parte atada a un token por
// clase (tile `ink`, barra y centro `base`, discos `accent`).
export function Logo({ size = 'md', decorative = false }: LogoProps) {
  return (
    <svg
      className={size === 'lg' ? 'bv-logo bv-logo--lg' : 'bv-logo'}
      viewBox="0 0 512 512"
      focusable="false"
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : BRAND.name}
      aria-hidden={decorative ? true : undefined}
    >
      <rect className="bv-logo__tile" width="512" height="512" rx="112" />
      <path
        className="bv-logo__bar"
        d="M168 256 L344 256"
        fill="none"
        strokeWidth="30"
        strokeLinecap="round"
      />
      <path
        className="bv-logo__plate"
        d="M168 156 L168 356 M344 156 L344 356 M110 206 L110 306 M402 206 L402 306"
        fill="none"
        strokeWidth="38"
        strokeLinecap="round"
      />
      <circle className="bv-logo__core" cx="256" cy="256" r="22" />
    </svg>
  );
}
