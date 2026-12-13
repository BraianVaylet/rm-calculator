# Plan 008 — Gráfico de progresión (FE-15)

> Implementa [`spec.md`](spec.md) y [`tech.md`](tech.md). Tareas en [`tasks.md`](tasks.md). Consume `ExerciseDetail.entries` (`useExercise`, FE-4) y se monta en la sección del historial de `ExerciseDetail`.

**Objetivo:** ver de un vistazo si el RM de un ejercicio sube, con un gráfico que se toca con el pulgar.

**Arquitectura:** toda la geometría es una función pura de dominio (`src/domain/chart.ts`) probada con tablas; el componente solo mide el ancho, dibuja el SVG que le devuelve `layout` y traduce toques y flechas a un índice con `nearestIndex`.

## Stack

El de [`000/plan.md`](../000-fundaciones/plan.md). **Sin dependencias nuevas** (Art. III, GRA-A6). Skill `dataviz` antes de escribir el componente.

## Decisiones

1. **Ancho medido con `ResizeObserver`** sobre el contenedor (jsdom no lo tiene: el test inyecta un ancho fijo por prop `width`, opcional; sin prop, se mide). Así los textos del SVG no se estiran como con un `viewBox` fijo.
2. **Alto fijo 160 px, padding 24 px** (rótulos de min/max y de fechas dentro del padding).
3. **Selección por defecto: el último punto** (el vigente si no hay empate de fecha). El estado es local del componente; cambiar de ejercicio lo reinicia (`key={exercise.id}`).
4. **Toque con `pointerdown`/`pointermove`** y `setPointerCapture` sobre un `<rect>` transparente que cubre el área de trazado; `touch-action: pan-y` para no bloquear el scroll vertical de la página.
5. **Teclado:** el contenedor con `role="img"` no es interactivo; el foco va a un `<div tabIndex=0 role="group" aria-label="Seleccionar punto del gráfico">` que envuelve el SVG y escucha ← / →. El detalle del punto va en `aria-live="polite"`.
6. **Colores solo por clase** en `src/styles/app.css` (`.bv-chart__line`, `__dot`, `__dot--selected`, `__label`) con tokens; el SVG no lleva `fill`/`stroke` literales.

## Archivos

| Archivo | Responsabilidad |
| --- | --- |
| `src/domain/chart.ts` (+ test) | `progressPoints`, `dayNumber`, `layout`, `nearestIndex`, `chartLabel` |
| `src/ui/ProgressChart.tsx` (+ test) | SVG, medición, toque, teclado, detalle del punto |
| `src/styles/app.css` | Clases `bv-chart*` con tokens |
| `src/pages/ExerciseDetail.tsx` (+ test) | Monta el gráfico arriba de la lista del historial |

## Verificación constitucional

| Artículo | Cómo se cumple |
| --- | --- |
| Mobile-first | Ancho 100 %, área táctil = todo el trazado; 320 y 360 px |
| Tokens / dark mode | Solo clases con `var(--token)`; claro y oscuro verificados |
| Acento escaso | Solo el punto seleccionado (selección) |
| Dependencias | Ninguna (test de repo sobre `package.json`) |
| TDD | Dominio con tablas antes que el componente |

## Criterio → test

| Criterio | Test |
| --- | --- |
| GRA-A1, A2 | `ProgressChart.test.tsx`, `ExerciseDetail.test.tsx` |
| GRA-A3 | `ProgressChart.test.tsx` (pointer y flechas) + `chart.test.ts` (`nearestIndex`) |
| GRA-A4, A6 | `ProgressChart.test.tsx` (sin colores literales en el markup; `package.json` sin librerías de gráficos) |
| GRA-A5 | `ProgressChart.test.tsx` (`width: 100%`) + verificación en navegador a 320 px |
| GRA-A7 | `chart.test.ts` (`layout`) |
| GRA-A8 | `chart.test.ts` (`chartLabel`) + `ProgressChart.test.tsx` |
