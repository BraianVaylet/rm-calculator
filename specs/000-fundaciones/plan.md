# Plan 000 — Fundaciones

> Implementa [`spec.md`](spec.md) y [`tech.md`](tech.md). Tareas en [`docs/ACTION_PLAN.md`](../../docs/ACTION_PLAN.md) (`INF-*`, `DOM-1..3`, `UI-1..3`, `DATA-1..2`). Decisiones de plataforma en `docs/BITACORA.md` (`DEC-1`, `DEC-3`).

## Stack

| Capa | Elección | Versión fijada |
| --- | --- | --- |
| Runtime de desarrollo | Node 24 LTS + pnpm 11 | `.nvmrc`, `packageManager` |
| Lenguaje | TypeScript `strict` (compilador nativo 7.x) | 7.0.2 |
| Build / dev server | Vite + `@vitejs/plugin-react` | 8.4.2 / 6.3.1 |
| UI | React + React DOM | 19.3.1 |
| Router | React Router (modo librería, `createBrowserRouter`) | 8.5.4 |
| Validación de esquemas | Zod | 4.6.7 |
| Estilos | CSS propio: `tokens.css` + `bundle.css` de `design-system/` | — |
| Fuentes | Montserrat self-hosted (Fontsource) _(enmienda 2026-12-23, `DEC-9`; antes Archivo + IBM Plex Mono)_ | 5.3.0 |
| Plataforma | Firebase JS SDK modular (Auth, Firestore, App Check) | 13.4.0 |
| Tests | Vitest + jsdom + Testing Library | 5.1.2 / 31.2.0 / 16.3.3 |
| Lint y formato | Biome | 2.6.11 |
| Emuladores / deploy | `firebase-tools` | 15.37.0 |

Versiones exactas (sin `^`): el lockfile y `package.json` coinciden y una actualización es siempre un cambio explícito (Dependabot en `INF-4`).

## Dependencias justificadas (Art. III)

Cada una: qué aporta, por qué no a mano, costo. Las de producción son las únicas que llegan al bundle.

### Producción

| Paquete | Aporta | Por qué no a mano | Costo |
| --- | --- | --- | --- |
| `react`, `react-dom` | Componentes y render reactivo | Base de toda la UI; reescribirlo no tiene sentido | ~60 KB gz, la base del bundle |
| `react-router` | Rutas, guardas con redirección y `state`, 404 | Guardas con destino recordado (FUN-A4/A5), history y scroll son fáciles de hacer mal | ~15 KB gz |
| `zod` | Esquemas de dominio y `fields` de `VALIDATION` | Validación con mensajes por campo y tipos inferidos; los límites salen de `limits.ts` | ~15 KB gz; con import selectivo menos _(desde 2026-12-22 se importa de `zod/mini`: 17 kB gz menos)_ |
| `@fontsource/montserrat` _(`DEC-9`; reemplaza a `@fontsource/archivo` y `@fontsource/ibm-plex-mono` de UI-1)_ | Montserrat 400/500/600 como woff2 del mismo origen | Bajarlas a mano de Google Fonts y mantener los `@font-face` con `unicode-range` es trabajo repetitivo; el paquete es solo CSS + archivos de fuente, sin JS | ~56 KB de woff2, solo subset latin, cacheados con hash inmutable. Licencia OFL-1.1 |
| `firebase` | Auth, Firestore offline, App Check | Es la plataforma (Art. V). SDK oficial, sin capa encima | El más grande: solo módulos usados (`firebase/auth`, `firebase/firestore`, `firebase/app-check`). Se mide en `INF-4` |

### Desarrollo

| Paquete | Aporta | Por qué |
| --- | --- | --- |
| `typescript` | `tsc --noEmit` como gate | Art. VII. La 7.x es la nativa: typecheck ~10× más rápido, mismo lenguaje |
| `vite`, `@vitejs/plugin-react` | Dev server, build con hash, JSX | Estándar; el plugin agrega Fast Refresh |
| `vitest`, `jsdom` | Runner y DOM simulado | Comparte config con Vite; proyectos `unit` y `emulator` |
| `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom` | Tests de comportamiento observable | Art. VIII.5: se prueba lo que ve el usuario, no la implementación |
| `@biomejs/biome` | Lint + formato en un binario | Reemplaza ESLint + Prettier con una sola dependencia |
| `@types/react`, `@types/react-dom` | Tipos | Necesarios con `strict` |
| `firebase-tools` _(INF-2)_ | Emuladores y deploy | Art. V: dev y tests contra emuladores |
| `@firebase/rules-unit-testing` _(INF-2)_ | Tests de Security Rules | Art. IV.7 |
| `vite-plugin-pwa` _(FE-8)_ | Service worker con precache e invalidación por hash | Un SW a mano con precache versionado y `navigateFallbackDenylist` es fácil de romper |
| `@playwright/test` _(TEST-1)_ | E2E con viewports móviles | Criterio de éxito de 000 (≤ 3 toques) |

**Descartadas:** Tailwind (CSS propio, `DEC-1`), librerías de UI/íconos/gráficos (Art. III), ORM o wrappers de Firestore (Art. III), React Query (la reactividad la dan las suscripciones de Firestore), date-fns/dayjs (solo hace falta `dd/mm/aaaa` y fecha local: `Intl` alcanza).

## Estructura de archivos

```
src/
  domain/        puro, sin I/O (limits, schemas, errors, format, alias, exercises, entries, calculator, load, accent, brand)
  data/
    ports.ts     contratos de 000 tech §2
    firebase/    único lugar que importa firebase/*
    pendingTracker.ts
  hooks/         estado de vista sobre puertos
  ui/            componentes (emiten clases bv-*)
  pages/         pantallas
  app/           router, guardas, layout, providers
  styles/        tokens.css y bundle.css (copias de design-system/), fonts.css, app.css
  test/          setup, fakes, helpers de render
public/          theme-init.js, fuentes, íconos, imágenes de técnica
tests/rules/     tests de Security Rules (emulador)
```

Biome prohíbe importar `firebase/*` fuera de `src/data/firebase/` (`noRestrictedImports`).

## Verificación constitucional

| Artículo | Cómo se cumple |
| --- | --- |
| I Mobile-first | `.bv-container` de 448 px; pruebas a 320/360 px |
| II Tokens | Solo `var(--…)`; Biome + revisión; copias sincronizadas de `design-system/` |
| III Dependencias | Tabla de arriba; versiones exactas |
| IV Seguridad | Rules deny-by-default con tests; límites únicos; CSP en `firebase.json`; secretos fuera del repo |
| V Plataforma | Firebase sola; emuladores con proyecto `demo-` |
| VI Dark mode | `theme-init.js` síncrono antes del bundle |
| VII Verificación | `lint`, `typecheck`, `test` en local y CI |
| VIII TDD | Pares test → implementación en cada tarea |
| IX Idioma | Textos literales de las specs; `Intl` con `es-AR` |

## Criterio → test (000)

| Criterio | Nivel | Tarea |
| --- | --- | --- |
| FUN-A1 | E2E (320 y 360 px, sin scroll horizontal) | TEST-1 |
| FUN-A2 | Componente (`AppHeader`) | UI-3 |
| FUN-A3 | Componente (guardas con sesión `undefined`) | UI-3 |
| FUN-A4, A5 | Componente (router con `AuthService` fake) | UI-3 |
| FUN-A6 | Componente (texto literal del 404) | UI-3 |
| FUN-A7 | Unit (`format.ts`) | DOM-3 |
| FUN-A8 | Unit (paridad `theme-init.js` ↔ `accent.ts`) + manual | UI-1 |
| FUN-A9 | Componente (roles y nombres accesibles) | UI-2, UI-3 |
| FUN-A10 | Unit (`toAppError` de un error desconocido) | DOM-2 |
