import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import firebaseJson from './firebase.json';
import { globalHeaders, type HostingConfig, withEmulatorOrigins } from './src/build/hostingHeaders';
import { pwaOptions } from './src/build/pwaOptions';
import { BRAND } from './src/domain/brand';

/** `%BRAND_NAME%` en index.html sale de brand.ts: renombrar (DEC-2) es un solo cambio. */
function brandName(): Plugin {
  return {
    name: 'brand-name',
    transformIndexHtml: (html) => html.replaceAll('%BRAND_NAME%', BRAND.name),
  };
}

export default defineConfig({
  plugins: [
    react(),
    brandName(),
    // 006 tech §4 y 007 tech §5.
    VitePWA(pwaOptions),
  ],
  // 127.0.0.1 y no localhost: mismo sitio que los emuladores (firebase.json), así
  // el iframe del emulador de Auth no queda con almacenamiento particionado y el
  // resultado del redirect de Google llega (FE-1).
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  // Preview = E2E: las cabeceras de producción (firebase.json), más los emuladores (INF-5).
  preview: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true,
    headers: withEmulatorOrigins(globalHeaders(firebaseJson.hosting as HostingConfig), [
      'http://127.0.0.1:9099',
      'http://127.0.0.1:8080',
    ]),
  },
  build: { target: 'es2023', sourcemap: true },
});
