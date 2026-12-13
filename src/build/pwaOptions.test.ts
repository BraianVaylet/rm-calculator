import { describe, expect, it } from 'vitest';
import { BRAND } from '../domain/brand';
import { pwaOptions } from './pwaOptions';

// La config del service worker y del manifest fija criterios de spec: se prueba
// acá porque el plugin solo la ejecuta en `vite build` (007 plan, decisiones 2–5).
describe('pwaOptions', () => {
  it('versión nueva sin preguntar ni esperar a que se cierren las pestañas (APA-A11)', () => {
    expect(pwaOptions.registerType).toBe('autoUpdate');
    expect(pwaOptions.workbox?.skipWaiting).toBe(true);
    expect(pwaOptions.workbox?.clientsClaim).toBe(true);
    expect(pwaOptions.workbox?.cleanupOutdatedCaches).toBe(true);
  });

  it('navegación offline con index.html salvo los callbacks de Firebase Auth (OFF-A8)', () => {
    expect(pwaOptions.workbox?.navigateFallback).toBe('/index.html');
    const deny = pwaOptions.workbox?.navigateFallbackDenylist ?? [];
    const denied = (path: string) => deny.some((pattern) => pattern.test(path));
    expect(denied('/__/auth/handler')).toBe(true);
    expect(denied('/__/auth/iframe')).toBe(true);
    expect(denied('/exercises/abc')).toBe(false);
    expect(denied('/cuenta')).toBe(false);
  });

  it('precachea el build: js, css, html, svg, png y woff2; sin webp desde FE-10 (006 tech §4)', () => {
    expect(pwaOptions.workbox?.globPatterns).toEqual(['**/*.{js,css,html,svg,png,woff2}']);
  });

  // APA-A10 (lo que se ve instalada en un dispositivo es manual).
  it('manifest de 007 tech §5 con el nombre de brand.ts y el fondo claro del design system', () => {
    const manifest = pwaOptions.manifest;
    expect(manifest).toMatchObject({
      name: BRAND.name,
      short_name: BRAND.name,
      lang: 'es',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      orientation: 'portrait',
      background_color: '#ffffff',
      theme_color: '#ffffff',
    });
    // `manifest` es `false | ManifestOptions`: `?.` no descarta el `false`.
    if (!manifest) throw new Error('sin manifest');
    expect(manifest.icons?.map((icon) => [icon.src, icon.sizes, icon.purpose])).toEqual([
      ['/icons/icon.svg', 'any', 'any'],
      ['/icons/icon-192.png', '192x192', 'any'],
      ['/icons/icon-512.png', '512x512', 'any'],
      ['/icons/icon-maskable-512.png', '512x512', 'maskable'],
    ]);
  });
});
