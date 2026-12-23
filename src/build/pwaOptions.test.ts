import { describe, expect, it } from 'vitest';
import { BRAND } from '../domain/brand';
import { pwaOptions } from './pwaOptions';

// La config del service worker y del manifest fija criterios de spec: se prueba
// acá porque el plugin solo la ejecuta en `vite build` (007 plan, decisiones 2–5).
describe('pwaOptions', () => {
  // APA-A11 (enmienda v2): la app nunca se actualiza sola. El service worker nuevo espera
  // a que el usuario toque «Actualizar»; lo registra la app (useRegisterSW), no un script.
  it('versión nueva con aviso: prompt, sin skipWaiting ni clientsClaim (APA-A11)', () => {
    expect(pwaOptions.registerType).toBe('prompt');
    expect(pwaOptions.injectRegister).toBe(false);
    expect(pwaOptions.workbox?.skipWaiting).toBeUndefined();
    expect(pwaOptions.workbox?.clientsClaim).toBeUndefined();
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

  // La usa solo quien arma la vista previa del link: en el teléfono es peso muerto.
  it('USO-A19: la imagen de la vista previa no se precarga', () => {
    expect(pwaOptions.workbox?.globIgnores).toContain('share.png');
  });

  // MEJ-A4 (enmienda 2026-12-17): Chrome pinta la barra de navegación de la app
  // instalada con el `theme_color` del manifest, fijo; la web no la puede cambiar al
  // alternar el tema. Sin `theme_color`, la barra sigue el tema del teléfono.
  it('MEJ-A4: el manifest no fija theme_color, ni el default del plugin', () => {
    const manifest = pwaOptions.manifest;
    if (!manifest) throw new Error('sin manifest');
    expect(manifest.theme_color).toBeUndefined();
    // vite-plugin-pwa completa con `Object.assign(default, manifest)` y su default trae
    // `theme_color: '#42b883'`: la clave tiene que estar, con `undefined`, para pisarlo.
    expect('theme_color' in manifest).toBe(true);
    const emitted = JSON.parse(JSON.stringify({ theme_color: '#42b883', ...manifest }));
    expect(emitted).not.toHaveProperty('theme_color');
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

  // APA-A10 (enmienda 2026-12-16, DEC-2): el nombre que se ve instalada.
  it('APA-A10: la app instalada lleva el nombre nuevo (DEC-8)', () => {
    expect(pwaOptions.manifest).toMatchObject({ name: "RM DN'T-QT.", short_name: "RM DN'T-QT." });
  });
});
