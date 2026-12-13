import { BRAND } from '../domain/brand.ts';

/** Marcadores `%BRAND_*%` de index.html desde brand.ts: renombrar (DEC-2) es un solo cambio. */
export function brandHtml(html: string): string {
  return html.replaceAll('%BRAND_NAME%', BRAND.name).replaceAll('%BRAND_TAGLINE%', BRAND.tagline);
}
