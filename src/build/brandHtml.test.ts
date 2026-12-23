import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BRAND } from '../domain/brand';
import { brandHtml, splashHtml } from './brandHtml';

const indexHtml = readFileSync('index.html', 'utf8');

// REL-1: Lighthouse marcó la falta de meta description y un robots.txt que
// en realidad era index.html (el rewrite de la SPA lo atendía).
describe('index.html con la marca', () => {
  it('reemplaza todos los marcadores de brand.ts', () => {
    const html = brandHtml(indexHtml);
    expect(html).not.toMatch(/%BRAND_[A-Z]+%/);
    expect(html).toContain(`<title>${BRAND.name}</title>`);
  });

  it('tiene meta description con el tagline', () => {
    expect(brandHtml(indexHtml)).toContain(
      `<meta name="description" content="${BRAND.tagline}" />`,
    );
  });
});

describe('vista previa al compartir el link', () => {
  const head = () => brandHtml(indexHtml);

  it('USO-A19: nombre, descripción y dirección pública salen de brand.ts', () => {
    expect(BRAND.url).toBe('https://rm-calculator-bv.web.app');
    expect(head()).toContain('<meta property="og:type" content="website" />');
    expect(head()).toContain(`<meta property="og:title" content="${BRAND.name}" />`);
    expect(head()).toContain(`<meta property="og:description" content="${BRAND.tagline}" />`);
    expect(head()).toContain(`<meta property="og:url" content="${BRAND.url}/" />`);
    expect(head()).toContain('<meta name="twitter:card" content="summary_large_image" />');
  });

  // Quien arma la vista previa no resuelve direcciones relativas.
  it('USO-A19: la imagen es absoluta y el archivo existe', () => {
    const image = head().match(/<meta property="og:image" content="([^"]+)" \/>/)?.[1] ?? '';
    expect(image.startsWith(`${BRAND.url}/`)).toBe(true);
    expect(existsSync(`public${image.slice(BRAND.url.length)}`)).toBe(true);
  });
});

describe('pantalla de inicio en el primer pintado', () => {
  it('MEJ-A14: #root trae la pantalla de inicio antes de que cargue el JavaScript', () => {
    const html = brandHtml(indexHtml);
    expect(html).toContain(`<div id="root">${splashHtml()}</div>`);
    expect(splashHtml()).toContain(BRAND.name);
    expect(splashHtml()).toContain('ES UNA PROMESA');
    // Sin colores escritos: fondo y trazo salen de los tokens, así sigue el tema.
    expect(splashHtml()).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  });
});

describe('robots.txt', () => {
  it('es un archivo estático, no cae en el rewrite de la SPA', () => {
    expect(existsSync('public/robots.txt')).toBe(true);
    expect(readFileSync('public/robots.txt', 'utf8')).toMatch(/^User-agent: \*$/m);
  });
});
