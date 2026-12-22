import { BRAND, LOGO } from '../domain/brand.ts';

/**
 * Pantalla de inicio en HTML estático (MEJ-A14): va dentro de #root y se ve desde el
 * primer pintado, antes de que cargue el JavaScript; React la reemplaza al montar.
 * Es el mismo marcado que `Splash` (src/ui/Splash.tsx).
 */
export function splashHtml(): string {
  const paths = LOGO.paths.map((d) => `<path d="${d}"></path>`).join('');
  return [
    '<div class="bv-splash" role="status" aria-label="Cargando">',
    `<svg class="bv-logo" viewBox="${LOGO.viewBox}" focusable="false" aria-hidden="true">`,
    `<g class="bv-logo__hand" transform="${LOGO.transform}" fill="none" stroke-width="${LOGO.strokeWidth}" stroke-linecap="round" stroke-linejoin="round">`,
    paths,
    '</g></svg>',
    '<p class="bv-splash__name">',
    `<span class="bv-splash__line">${BRAND.name}</span>`,
    `<span class="bv-splash__line">${BRAND.motto}</span>`,
    '</p></div>',
  ].join('');
}

/** Marcadores `%BRAND_*%` de index.html desde brand.ts: renombrar (DEC-2) es un solo cambio. */
export function brandHtml(html: string): string {
  return html
    .replaceAll('%BRAND_NAME%', BRAND.name)
    .replaceAll('%BRAND_TAGLINE%', BRAND.tagline)
    .replaceAll('%BRAND_URL%', BRAND.url)
    .replaceAll('%BRAND_SPLASH%', splashHtml());
}
