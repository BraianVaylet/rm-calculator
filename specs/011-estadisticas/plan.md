# Plan 011 — RM-DQ, versión y estadísticas (DEC-2, FE-18, DOM-12, FE-19)

> Implementa [`spec.md`](spec.md) y [`tech.md`](tech.md), más las enmiendas APA-A10 (007) y CTA-A11, CTA-A12 (002). Tareas en [`tasks.md`](tasks.md).

**Objetivo:** que la app instalada se llame «RM-DQ», que «Tu cuenta» muestre la versión y lleve a una pantalla de estadísticas con el % de evolución por período y el RM de cada ejercicio.

**Arquitectura:** el cálculo es dominio puro (`src/domain/stats.ts`) sobre `progressPoints` de 008. Los datos salen del puerto que ya existe: `useStats` compone `watchList` con un `watchDetail` por ejercicio con marca. La versión es un `define` de Vite leído en un solo módulo.

## Stack

El de [`000/plan.md`](../000-fundaciones/plan.md). **Sin dependencias nuevas** (Art. III).

## Decisiones

1. **Sin método nuevo en `ExercisesRepository`.** Un `collectionGroup('entries')` pediría un campo `uid` en cada registro, reglas nuevas e índice; leer los historiales con `watchDetail` no toca datos, reglas ni contratos, y anda offline desde la caché. El costo (N suscripciones mientras la pantalla está abierta) es chico para las decenas de ejercicios de un atleta.
2. **Base = marca vigente al inicio del período.** Si el RM fue 100 en enero y 110 en octubre, en «6 meses» la evolución es +10 %, aunque en el período haya una sola marca: eso es lo que cambió en el período.
3. **Sin color para el %.** El signo dice la dirección; el acento queda para la selección (regla 7) y `success`/`danger` no se usan como decoración.
4. **«RM por ejercicio» reutiliza `ExerciseRow`** de la Home: mismo formato, mismo link, cero UI nueva.
5. **Versión desde `package.json`**, `0.1.0` de arranque, inyectada por `define: { __APP_VERSION__ }`. Un test de repo compara `APP_VERSION` con `package.json`.
6. **Período por defecto «Todo»:** siempre muestra algo con dos marcas; el atleta acota si quiere.
7. **`today` lo calcula la página** con `todayLocal()` y lo pasa al dominio; los tests de página fijan la fecha con `vi.setSystemTime` (solo `Date`).

## Archivos

| Archivo | Responsabilidad |
| --- | --- |
| `src/domain/brand.ts` | `name: 'RM-DQ'` |
| `public/icons/{icon,favicon}.svg`, `design-system/assets/Brand/*.svg`, `design-system/**` textos | Nombre en `aria-label`/`<title>` y en docs |
| `package.json`, `vite.config.ts`, `src/vite-env.d.ts`, `src/app/version.ts` (+ test) | Versión |
| `src/domain/stats.ts` (+ test) | `PERIODS`, `periodStart`, `evolution`, `summarize`, `formatPercent` |
| `src/hooks/useStats.ts` (+ test) | Lista + detalles de los ejercicios con marca |
| `src/pages/Stats.tsx` (+ test) | Pantalla `/estadisticas` |
| `src/app/router.tsx` | Ruta |
| `src/pages/Account.tsx` (+ test) | Link «Estadísticas» y «Versión …» |
| `src/styles/app.css` | `bv-stats__*` con tokens |
| `src/build/traceability.ts`, `traceability.manual.ts` | Prefijo `STA`; pendientes mientras no haya test |
| `design-system/01-paginas.md` | `/estadisticas` y los agregados de `/cuenta` |

## Verificación constitucional

| Artículo | Cómo se cumple |
| --- | --- |
| Mobile-first | Filas ≥ 44 px, `Segmented` a ancho completo; 320 y 360 px |
| Capas | Dominio puro; la página solo usa hooks y puertos; nada de `firebase/*` |
| Offline-first | Solo lecturas, servidas desde la caché sin red |
| Tokens / dark mode | Solo `var(--token)`; claro y oscuro verificados |
| Dependencias | Ninguna |
| TDD | Dominio con tablas antes que hook y página |

## Criterio → test

| Criterio | Test |
| --- | --- |
| APA-A10 | `src/build/pwaOptions.test.ts` |
| CTA-A11 | `src/app/version.test.ts`, `src/pages/Account.test.tsx` |
| CTA-A12 | `src/pages/Account.test.tsx` |
| STA-A3, A5, A6, A10 | `src/domain/stats.test.ts` |
| STA-A4, A7 | `stats.test.ts` + `src/pages/Stats.test.tsx` |
| STA-A1, A2, A8, A9 | `src/pages/Stats.test.tsx` (+ `useStats.test.tsx` para A9) |
