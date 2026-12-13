import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BRAND } from '../domain/brand';
import { brandHtml } from './brandHtml';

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

describe('robots.txt', () => {
  it('es un archivo estático, no cae en el rewrite de la SPA', () => {
    expect(existsSync('public/robots.txt')).toBe(true);
    expect(readFileSync('public/robots.txt', 'utf8')).toMatch(/^User-agent: \*$/m);
  });
});
