import type { VitePWAOptions } from 'vite-plugin-pwa';
import { BRAND } from '../domain/brand.ts';

// Config de vite-plugin-pwa (006 tech §4, 007 tech §5). Vive acá y no en
// vite.config.ts para poder probarla: decisiones en specs/007-apariencia-instalable/plan.md.

/** Fondo del tema claro (`base` de design-system/tokens.css), no el `#F7F8F3` viejo (plan §2). */
const BASE_LIGHT = '#ffffff';

export const pwaOptions: Partial<VitePWAOptions> = {
  // APA-A11 (enmienda v2): nunca `autoUpdate`. Recargar sola a mitad de una serie le cambia
  // la pantalla al atleta; la versión nueva espera al «Actualizar» de UpdateNotice.
  registerType: 'prompt',
  // Lo registra la app con `useRegisterSW` (src/app/updateRegistration.tsx): sin script aparte.
  injectRegister: false,
  // Los íconos ya entran por `globPatterns`; sin esto quedan dos veces en el precache.
  includeManifestIcons: false,
  manifest: {
    name: BRAND.name,
    short_name: BRAND.name,
    description: BRAND.tagline,
    lang: 'es',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: BASE_LIGHT,
    // MEJ-A4 (enmienda 2026-12-17): Chrome pinta la barra de navegación de la app instalada
    // con `theme_color`, fijo (el <meta> que alterna el tema solo mueve la barra de estado).
    // Sin él, la barra sigue el tema del teléfono. `undefined` y no ausente: el plugin
    // completa con un default (`#42b883`) por `Object.assign`.
    theme_color: undefined as unknown as string,
    icons: [
      { src: '/icons/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  },
  workbox: {
    globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
    // La imagen de la vista previa la piden los chats, no la app (USO-A19).
    globIgnores: ['share.png'],
    // Sin skipWaiting ni clientsClaim: el SW nuevo queda en `waiting` hasta que el usuario
    // acepta (APA-A11); `updateServiceWorker(true)` lo activa y recarga.
    cleanupOutdatedCaches: true,
    // El plugin ya pone `index.html` por defecto; se explicita para que el denylist de abajo
    // tenga a qué aplicar y no dependa de un default.
    navigateFallback: '/index.html',
    // Los callbacks de Firebase Auth (/__/auth/handler, /__/auth/iframe) llegan al servidor.
    navigateFallbackDenylist: [/^\/__\//],
  },
};
