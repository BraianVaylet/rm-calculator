import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

// Proyectos: `unit` corre sin red. `emulator` (reglas e integración) corre
// contra Firebase Emulator Suite: `pnpm test` lo envuelve en emulators:exec,
// que exporta FIRESTORE_EMULATOR_HOST y FIREBASE_AUTH_EMULATOR_HOST.
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      projects: [
        {
          extends: true,
          test: {
            name: 'unit',
            environment: 'jsdom',
            include: ['src/**/*.test.{ts,tsx}'],
            setupFiles: ['src/test/setup.ts'],
            restoreMocks: true,
            // Sin esto Vitest entrega los .css vacíos, también con ?raw, y los tests de
            // paridad de tokens pasarían comparando vacío con vacío.
            css: { include: [/\.css/] },
          },
        },
        {
          extends: true,
          test: {
            name: 'emulator',
            environment: 'node',
            include: ['tests/**/*.test.ts'],
            // Un solo emulador compartido: los archivos no corren en paralelo.
            fileParallelism: false,
            testTimeout: 15_000,
            hookTimeout: 30_000,
          },
        },
      ],
    },
  }),
);
