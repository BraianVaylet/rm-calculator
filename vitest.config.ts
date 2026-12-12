import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

// Proyectos: `unit` corre sin red. El proyecto `emulator` (reglas e
// integración contra Firebase Emulator Suite) se suma en INF-2.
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
      ],
    },
  }),
);
