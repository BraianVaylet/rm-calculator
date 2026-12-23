import { BOX } from '../domain/brand';

/**
 * Logo del box en el color del texto (APA-A14). El dibujo es una máscara (`.bv-box-logo` en
 * app.css): una sola imagen sirve para los dos temas.
 */
export function BoxLogo({ size = 'md' }: { size?: 'md' | 'lg' }) {
  return <span className="bv-box-logo" data-size={size} role="img" aria-label={BOX.name} />;
}

/** Pie de todas las pantallas (APA-A14): va último dentro de `<main>`. */
export function BoxFooter() {
  return (
    <footer className="bv-footer">
      <BoxLogo />
    </footer>
  );
}
