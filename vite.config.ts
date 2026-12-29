import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import firebaseJson from './firebase.json' with { type: 'json' };
import pkg from './package.json' with { type: 'json' };
import { brandHtml } from './src/build/brandHtml.ts';
import {
  globalHeaders,
  type HostingConfig,
  withEmulatorOrigins,
} from './src/build/hostingHeaders.ts';
import { pwaOptions } from './src/build/pwaOptions.ts';

function brandName(): Plugin {
  return { name: 'brand-name', transformIndexHtml: brandHtml };
}

export default defineConfig({
  // Versión visible en «Tu cuenta» (CTA-A11); se lee solo en src/app/version.ts.
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [
    react(),
    brandName(),
    // 006 tech §4 y 007 tech §5.
    VitePWA(pwaOptions),
  ],
  // REL-1: Firestore trae `re2js` para operadores de pipelines que la app no usa.
  resolve: {
    alias: {
      re2js: fileURLToPath(new URL('./src/build/re2jsNative.ts', import.meta.url)),
    },
  },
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
