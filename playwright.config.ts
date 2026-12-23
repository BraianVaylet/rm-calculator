import { defineConfig, devices } from '@playwright/test';

// TEST-1 (specs/000-fundaciones/test-1.md). Contra el build de producción servido por
// `vite preview`, con los emuladores que levanta `pnpm test:e2e`.
const BASE_URL = 'http://127.0.0.1:4173';

// Cambian lo que ven todas las cuentas: corren después de los dos dispositivos.
const CATALOG_CHANGES = /(orphan|new-exercise)\.spec\.ts$/;
const ACCESS_CODE = /access\.spec\.ts$/;

export default defineConfig({
  testDir: 'e2e',
  // Un emulador compartido; cada test usa su propio usuario.
  workers: 2,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    // El service worker es parte de lo que se prueba (OFF-A8).
    serviceWorkers: 'allow',
  },
  projects: [
    // Una vez antes de todo: el profe precarga el catálogo (v2, TEST-3).
    { name: 'setup', testMatch: /\.setup\.ts$/, use: { ...devices['Pixel 7'] } },
    {
      name: 'pixel-7',
      testIgnore: [CATALOG_CHANGES, ACCESS_CODE],
      use: { ...devices['Pixel 7'] },
      dependencies: ['setup'],
    },
    // Viewport y táctil de iPhone sobre Chromium: WebKit en Windows no es Safari (decisión 5).
    {
      name: 'iphone',
      testIgnore: [CATALOG_CHANGES, ACCESS_CODE],
      use: { ...devices['iPhone 15'], browserName: 'chromium' },
      dependencies: ['setup'],
    },
    // Cambios al catálogo compartido (TEST-3): después de los dos dispositivos, para no
    // alterar lo que ven los demás specs. Los otros proyectos no corren estos archivos.
    {
      name: 'catalog-changes',
      testMatch: CATALOG_CHANGES,
      use: { ...devices['Pixel 7'] },
      dependencies: ['pixel-7', 'iphone'],
    },
    // El código de acceso deja afuera a toda cuenta que no lo cargó: último y sin compañía.
    {
      name: 'access-code',
      testMatch: ACCESS_CODE,
      use: { ...devices['Pixel 7'] },
      dependencies: ['catalog-changes'],
    },
  ],
  webServer: {
    command: 'pnpm build && pnpm preview',
    url: BASE_URL,
    // Nunca reusar un preview levantado a mano: podría no apuntar a los emuladores.
    reuseExistingServer: false,
    timeout: 180_000,
    env: {
      VITE_USE_EMULATORS: 'true',
      // De prueba: pisa el de .env.local (CTA-A15).
      VITE_SUPPORT_WHATSAPP: '5491100000000',
    },
  },
});
